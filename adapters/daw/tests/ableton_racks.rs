use std::{
    collections::{BTreeMap, BTreeSet},
    sync::LazyLock,
};

use expect_test::expect_file;
use midiremap_convert::{convert, ChannelScope, Conversion};
use midiremap_daw::{rack_file, Daw, Packing};
use midiremap_kit::engine::{Catalog, EngineMap};
use midiremap_mapping::{Mapping, MissingDrums, Overrides, Unrecognized};
use midiremap_note::Note;
use midiremap_testkit::{every_note, every_note_keys};
use rayon::prelude::*;
use roxmltree::{Document, Node};

mod xml_path;

const ENGINES: [&str; 5] = [
    "ggd_invasion",
    "ezdrummer",
    "superior_drummer3",
    "general_midi",
    "addictive_drums2",
];
const NO_EDITS: &str = r#"{"edits":{},"srcEdits":{}}"#;
const OVERRIDES: &str = r#"{
    "edits": { "kick.main": 35 },
    "srcEdits": { "24": "snare1.hit", "100": "china.1.hit" }
}"#;

static CATALOG: LazyLock<Catalog> = LazyLock::new(Catalog::builtin);
const UNKNOWN: &str = "Unknown, ";

#[derive(Debug, Default)]
struct Chain {
    id: String,
    name: String,
    keys: Vec<(String, String)>,
    pitch: Option<i16>,
    devices: usize,
}

/// The rack's chains, read back from its XML, with every id the file gives a parameter.
struct Read {
    chains: Vec<Chain>,
    ids: Vec<String>,
}

fn read(xml: &str) -> Read {
    let mut chains: Vec<Chain> = Vec::new();
    let mut ids = Vec::new();
    let doc = Document::parse(xml).unwrap();
    for e in doc.descendants().filter(Node::is_element) {
        let name = e.tag_name().name();
        let path = xml_path::path(e, |n| n.tag_name().name().to_owned());
        let value = e.attribute("Value").map(str::to_owned);
        if matches!(name, "AutomationTarget" | "ModulationTarget" | "Pointee") {
            ids.push(e.attribute("Id").unwrap().to_owned());
        }
        if name == "MidiEffectBranchPreset" {
            chains.push(Chain {
                id: e.attribute("Id").unwrap().to_owned(),
                ..Chain::default()
            });
        }
        if let Some(chain) = chains.last_mut() {
            if path.ends_with("MidiEffectBranchPreset/Name") {
                chain.name = value.clone().unwrap();
            }
            if path.contains("ZoneSettings/KeyRange/") {
                chain.keys.push((name.to_owned(), value.clone().unwrap()));
            }
            if path.ends_with("DevicePresets/AbletonDevicePreset/Device") {
                chain.devices += 1;
            }
            if path.ends_with("MidiPitcher/Pitch/Manual") {
                chain.pitch = Some(value.unwrap().parse().unwrap());
            }
        }
    }
    Read { chains, ids }
}

fn single_key(chain: &Chain) -> u8 {
    let key = chain.keys[0].1.clone();
    assert_eq!(
        chain.keys,
        ["Min", "Max", "CrossfadeMin", "CrossfadeMax"]
            .map(|k| (k.to_owned(), key.clone()))
            .to_vec(),
        "chain {} holds one key",
        chain.name
    );
    key.parse().unwrap()
}

fn through_rack(xml: &str) -> BTreeMap<u8, u8> {
    let rack = read(xml);
    let mut out = BTreeMap::new();
    for chain in &rack.chains {
        assert!(chain.devices <= 1, "chain {}", chain.name);
        let key = single_key(chain);
        let to = i16::from(key) + chain.pitch.unwrap_or(0);
        assert_ne!(chain.pitch, Some(0), "chain {} shifts by 0", chain.name);
        assert!(
            out.insert(key, u8::try_from(to).unwrap()).is_none(),
            "two chains hold {key}"
        );
    }
    out
}

fn mapping(src: &str, tgt: &str, ov: &Overrides, missing: MissingDrums) -> Mapping<'static> {
    Mapping::new(
        CATALOG.get(src).unwrap(),
        CATALOG.get(tgt).unwrap(),
        ov,
        missing,
    )
}

fn unedited(src: &str, tgt: &str, unrecognized: Unrecognized) -> Mapping<'static> {
    mapping(src, tgt, &Overrides::default(), MissingDrums::Nearest).with_unrecognized(unrecognized)
}

fn rack_xml(mapping: &Mapping) -> String {
    rack_file(mapping, None).xml
}

fn converted(mapping: &Mapping) -> BTreeMap<u8, u8> {
    match convert(&every_note(), mapping, &ChannelScope::Auto.into()).unwrap() {
        Conversion::Done(converted) => every_note_keys(&converted.bytes),
        Conversion::Ask { .. } => panic!("the conversion asked which parts are the drums"),
    }
}

const PARTNERS: [&str; 2] = ["general_midi", "ggd_invasion"];

fn every_engine_with_each_partner() -> BTreeSet<(&'static str, &'static str)> {
    let wide = CATALOG
        .ids()
        .flat_map(|id| PARTNERS.into_iter().flat_map(move |p| [(id, p), (p, id)]));
    let core = ENGINES
        .into_iter()
        .flat_map(|src| ENGINES.into_iter().map(move |tgt| (src, tgt)));
    wide.chain(core).collect()
}

#[test]
fn a_remap_rack_plays_every_note_where_the_converter_puts_it() {
    let pairs = every_engine_with_each_partner();
    for ov_json in [NO_EDITS, OVERRIDES] {
        let ov: Overrides = serde_json::from_str(ov_json).unwrap();
        for missing in [MissingDrums::Nearest, MissingDrums::Drop] {
            for unrecognized in [Unrecognized::Remove, Unrecognized::Keep] {
                pairs.par_iter().for_each(|&(src, tgt)| {
                    let mapping = mapping(src, tgt, &ov, missing).with_unrecognized(unrecognized);
                    assert_eq!(
                        through_rack(&rack_xml(&mapping)),
                        converted(&mapping),
                        "{src} -> {tgt} ({missing}, {unrecognized}, overrides {ov_json})"
                    );
                });
            }
        }
    }
}

#[test]
fn a_kept_unknown_note_has_its_own_chain_named_after_the_drum_it_plays_and_no_device() {
    let src = CATALOG.get("ggd_invasion").unwrap();
    let tgt = CATALOG.get("ezdrummer").unwrap();
    let rack = read(&rack_xml(&unedited(
        "ggd_invasion",
        "ezdrummer",
        Unrecognized::Keep,
    )));
    let kept: Vec<(u8, String)> = rack
        .chains
        .iter()
        .filter(|c| c.name.starts_with(UNKNOWN))
        .map(|c| {
            assert_eq!(c.devices, 0, "chain {}", c.id);
            (single_key(c), c.name.clone())
        })
        .collect();
    let unknown: Vec<(u8, String)> = Note::ALL
        .into_iter()
        .filter(|&note| src.decode(note).is_none())
        .map(|note| {
            let name = tgt.decode(note).map_or_else(
                || "Unknown, kept".to_owned(),
                |canon| format!("Unknown, plays {}", canon.label()),
            );
            (note.get(), name)
        })
        .collect();
    let named = |prefix: &str| unknown.iter().any(|(_, name)| name.starts_with(prefix));
    assert!(named("Unknown, kept") && named("Unknown, plays "));
    assert_eq!(kept, unknown);
}

#[test]
fn a_removed_unknown_note_has_no_chain() {
    let xml = rack_xml(&unedited("ggd_invasion", "ezdrummer", Unrecognized::Remove));
    assert!(read(&xml)
        .chains
        .iter()
        .all(|c| !c.name.starts_with(UNKNOWN)));
}

#[test]
fn every_parameter_of_a_rack_has_its_own_id() {
    for unrecognized in [Unrecognized::Remove, Unrecognized::Keep] {
        let xml = rack_xml(&unedited("ggd_invasion", "ezdrummer", unrecognized));
        let ids = read(&xml).ids;
        let unique: BTreeSet<&String> = ids.iter().collect();
        assert!(ids.len() > 100, "{unrecognized}");
        assert_eq!(unique.len(), ids.len(), "{unrecognized}");
    }
}

#[test]
fn a_remap_rack_names_each_chain_after_its_drum_and_the_note_it_lands_on() {
    let xml = rack_xml(&unedited("general_midi", "ezdrummer", Unrecognized::Remove));
    let rack = read(&xml);
    let kick = rack.chains.iter().find(|c| single_key(c) == 36).unwrap();
    assert_eq!(kick.name, "Kick → 36");
    assert!(xml.contains(r#"<UserName Value="General MIDI → EZdrummer 3"/>"#));
}

/// Every element named exactly `Annotation` that holds text, with its path from the root.
fn info_texts(xml: &str) -> Vec<(String, String)> {
    Document::parse(xml)
        .unwrap()
        .descendants()
        .filter(|e| e.is_element() && e.tag_name().name() == "Annotation")
        .filter_map(|e| {
            let text = e.attribute("Value").filter(|v| !v.is_empty())?;
            Some((
                xml_path::path(e, |n| n.tag_name().name().to_owned()),
                text.to_owned(),
            ))
        })
        .collect()
}

const RACK_INFO: &str = "Ableton/GroupDevicePreset/Device/MidiEffectGroupDevice/Annotation";

#[test]
fn a_remap_rack_credits_the_site_in_its_info_text_alone() {
    let xml = rack_xml(&unedited("ggd_invasion", "ezdrummer", Unrecognized::Remove));
    assert_eq!(
        info_texts(&xml),
        [(
            RACK_INFO.to_owned(),
            "Plays drum MIDI written for GetGood Drums Invasion on EZdrummer 3. Made with drumverter.com."
                .to_owned()
        )]
    );
}

#[test]
fn a_note_name_rack_credits_the_site_in_its_info_text_alone() {
    let xml = Daw::AbletonLive.drum_map(CATALOG.get("ggd_invasion").unwrap());
    assert_eq!(
        info_texts(&xml),
        [(
            RACK_INFO.to_owned(),
            "Drum names for GetGood Drums Invasion, from drumverter.com: free drum MIDI conversion and drum maps."
                .to_owned()
        )]
    );
}

#[test]
fn a_note_name_rack_names_every_note_an_engine_plays_and_moves_none() {
    for map in CATALOG.engines() {
        let rack = read(&Daw::AbletonLive.drum_map(map));
        let named: Vec<(u8, String)> = rack
            .chains
            .iter()
            .map(|c| {
                assert_eq!(c.devices, 0, "{} {}", map.id(), c.name);
                (single_key(c), c.name.clone())
            })
            .collect();
        let played: Vec<(u8, String)> = map
            .source_notes()
            .into_iter()
            .map(|d| (d.note.get(), d.entry.label().to_owned()))
            .collect();
        assert_eq!(named, played, "{}", map.id());
    }
}

#[test]
fn a_rack_numbers_its_chains_in_order_from_zero() {
    for (src, tgt, unrecognized) in [
        ("ggd_halpern", "ggd_invasion", Unrecognized::Remove),
        ("ggd_invasion", "ezdrummer", Unrecognized::Keep),
    ] {
        let xml = rack_xml(&unedited(src, tgt, unrecognized));
        let ids: Vec<String> = read(&xml).chains.into_iter().map(|c| c.id).collect();
        let expected: Vec<String> = (0..ids.len()).map(|i| i.to_string()).collect();
        assert!(ids.len() > 1, "{src} -> {tgt}");
        assert_eq!(ids, expected, "{src} -> {tgt}");
    }
}

#[test]
fn a_keep_rack_from_invasion_to_ezdrummer_holds_a_chain_for_every_note() {
    let xml = rack_xml(&unedited("ggd_invasion", "ezdrummer", Unrecognized::Keep));
    assert_eq!(read(&xml).chains.len(), 128);
}

#[test]
fn a_remap_rack_matches_the_recorded_one() {
    let kit = |id: &str, snare: u8, crash: u8| {
        EngineMap::from_json(&format!(
            r#"{{"id":"{id}","name":"{id} kit","short_name":"{id}","notes":[
                {{"note":36,"canon":"kick.main","primary":true}},
                {{"note":{snare},"canon":"snare1.hit","primary":true}},
                {{"note":{crash},"canon":"crash.1.hit","primary":true}}]}}"#
        ))
        .unwrap()
    };
    let (src, tgt) = (kit("from", 38, 57), kit("to", 40, 49));
    let mapping = Mapping::new(&src, &tgt, &Overrides::default(), MissingDrums::Nearest)
        .with_unrecognized(Unrecognized::Remove);
    expect_file!["golden/small-remap.adg.xml"].assert_eq(&rack_xml(&mapping));
}

#[test]
fn a_rack_file_counts_its_dropped_drums() {
    let mapping = mapping(
        "superior_drummer3",
        "general_midi",
        &Overrides::default(),
        MissingDrums::Drop,
    );
    let dropped = rack_file(&mapping, None).dropped;
    assert!(dropped > 0);
    assert_eq!(dropped, mapping.dropped_drums().count());
}

#[test]
fn a_rack_file_is_gzip_packed() {
    let file = rack_file(
        &unedited("ggd_invasion", "ezdrummer", Unrecognized::Remove),
        None,
    );
    assert_eq!(file.packing, Packing::Gzip);
}

#[test]
fn a_rack_file_is_named_after_the_pair() {
    let file = rack_file(
        &unedited("ggd_invasion", "ezdrummer", Unrecognized::Remove),
        None,
    );
    assert_eq!(file.file_name, "GetGood Drums Invasion to EZdrummer 3.adg");
}

#[test]
fn a_preset_rack_file_is_named_after_the_preset() {
    let file = rack_file(
        &unedited("ggd_invasion", "ezdrummer", Unrecognized::Remove),
        Some("Kit: toms/2"),
    );
    assert_eq!(file.file_name, "Kit- toms-2.adg");
}

#[test]
fn a_preset_name_that_cleans_to_nothing_falls_back_to_the_pair() {
    let file = rack_file(
        &unedited("ggd_invasion", "ezdrummer", Unrecognized::Remove),
        Some("..."),
    );
    assert_eq!(file.file_name, "GetGood Drums Invasion to EZdrummer 3.adg");
}

#[test]
fn a_rack_is_a_live_11_preset_down_to_every_protection_number() {
    let xml = Daw::AbletonLive.drum_map(CATALOG.get("ggd_invasion").unwrap());
    assert!(xml.contains(r#"MinorVersion="11.0_11202""#));
    let protections = xml.matches("<OverwriteProtectionNumber ").count();
    assert!(protections > 1);
    assert_eq!(
        xml.matches(r#"<OverwriteProtectionNumber Value="2818"/>"#)
            .count(),
        protections
    );
}

#[test]
fn a_rack_writes_no_setting_only_live_12_reads() {
    let xml = rack_xml(&unedited(
        "ggd_halpern",
        "ggd_invasion",
        Unrecognized::Remove,
    ));
    for tag in [
        "BreakoutIsExpanded",
        "MpePitchBendUsesTuning",
        "ViewData",
        "SourceHint",
    ] {
        assert!(!xml.contains(&format!("<{tag} ")), "{tag}");
    }
}

#[test]
fn a_rack_asks_live_to_name_the_midi_editor_rows_after_its_chains() {
    let xml = Daw::AbletonLive.drum_map(CATALOG.get("ggd_invasion").unwrap());
    assert!(xml.contains(r#"<ShowsZonesInsteadOfNoteNames Value="true"/>"#));
}
