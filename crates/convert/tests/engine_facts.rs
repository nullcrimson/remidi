use midiremap_convert::{
    note_hits, source_advice, ChannelScope, Lacks, Named, NoteHits, SourceAdvice,
};
use midiremap_kit::{
    canon::Canon,
    engine::{Catalog, EngineMap},
};
use midiremap_testkit::played;
use support::{k, n};

pub mod support;

#[test]
fn every_builtin_names_its_vendor() {
    let b = Catalog::builtin();
    for id in b.ids() {
        assert!(b.get(id).and_then(EngineMap::vendor).is_some(), "{id}");
    }
}

fn hits_of(keys: &[(u8, usize)]) -> NoteHits {
    note_hits(&played(keys), ChannelScope::Auto).unwrap()
}

/// The advice for `hits` read as `src` and converted to `tgt`, over the built-in engines.
fn advice(hits: &NoteHits, src: &str, tgt: &str) -> SourceAdvice {
    let catalog = Catalog::builtin();
    let source = catalog.get(src).unwrap();
    source_advice(&catalog, hits, source, catalog.get(tgt))
        .advice()
        .clone()
}

/// The notes of the file a visitor converted from GGD Invasion (Halpern) though it was written
/// in the Toontrack layout: hat pedal, closed edge, open hats, kicks, snare, tight tip and a
/// crash.
fn toontrack_file() -> NoteHits {
    hits_of(&[
        (21, 4),
        (22, 8),
        (25, 2),
        (34, 1),
        (36, 6),
        (38, 4),
        (46, 2),
        (63, 2),
        (86, 1),
    ])
}

fn suggested(advice: &SourceAdvice) -> Option<&str> {
    match advice {
        SourceAdvice::Suggest { engine, .. } => Some(engine.as_str()),
        SourceAdvice::Fits | SourceAdvice::Unknown | SourceAdvice::LooksLikeTarget(_) => None,
    }
}

#[test]
fn a_toontrack_file_read_as_ggd_invasion_halpern_for_superior_drummer3_names_the_target_and_asks() {
    let advice = advice(
        &toontrack_file(),
        "ggd_invasion_halpern",
        "superior_drummer3",
    );
    assert!(matches!(
        advice,
        SourceAdvice::LooksLikeTarget(Named {
            ask: Some(Lacks::KickAndSnare),
            ..
        })
    ));
}

#[test]
fn a_toontrack_file_read_as_ggd_invasion_halpern_for_ezdrummer_names_the_target() {
    let advice = advice(&toontrack_file(), "ggd_invasion_halpern", "ezdrummer");
    assert!(matches!(advice, SourceAdvice::LooksLikeTarget(_)));
}

#[test]
fn a_toontrack_file_read_as_ggd_invasion_halpern_for_ezdrummer2_suggests_ezdrummer() {
    let advice = advice(&toontrack_file(), "ggd_invasion_halpern", "ezdrummer2");
    assert_eq!(suggested(&advice), Some("ezdrummer"));
}

#[test]
fn a_toontrack_file_read_as_ggd_invasion_halpern_for_general_midi_suggests_ezdrummer() {
    let advice = advice(&toontrack_file(), "ggd_invasion_halpern", "general_midi");
    assert_eq!(suggested(&advice), Some("ezdrummer"));
}

#[test]
fn a_toontrack_file_read_as_ggd_invasion_halpern_for_addictive_drums2_suggests_ezdrummer() {
    let advice = advice(
        &toontrack_file(),
        "ggd_invasion_halpern",
        "addictive_drums2",
    );
    assert_eq!(suggested(&advice), Some("ezdrummer"));
}

#[test]
fn a_general_midi_groove_read_as_another_layout_suggests_general_midi() {
    let groove = hits_of(&[(36, 16), (38, 8), (42, 16), (46, 4), (49, 2)]);
    let advice = advice(&groove, "ggd_invasion_halpern", "superior_drummer3");
    assert_eq!(suggested(&advice), Some("general_midi"));
}

fn decoded(engine: &str, note: u8) -> Option<Canon> {
    Catalog::builtin().get(engine).unwrap().decode(n(note))
}

#[test]
fn impact_xt_roomyrock_has_no_hat_ladder_for_its_loose_hat_on_46() {
    let catalog = Catalog::builtin();
    let roomyrock = catalog.get("impact_xt_roomyrock").unwrap();
    assert_eq!(roomyrock.decode(n(46)), Some(k("hat.loose")));
    assert!(roomyrock.hat_ladder().is_none());
}

#[test]
fn musescore_4_keys_general_midi_35_to_59_without_clap_or_vibraslap() {
    for note in 35..=59 {
        let want = match note {
            39 | 58 => None,
            _ => decoded("general_midi", note),
        };
        assert_eq!(decoded("musescore4", note), want, "note {note}");
    }
}

#[test]
fn monarch_reads_its_toms_and_open_hats_as_its_gm_and_invasion_presets_place_them() {
    let main = "rsdrums_monarch";
    let gm = "rsdrums_monarch_gm";
    assert_eq!(decoded(main, 45), decoded("ggd_invasion", 45));
    assert_eq!(decoded(main, 47), decoded("ggd_invasion", 47));
    for (monarch, general_midi) in [(47, 47), (43, 43), (41, 41)] {
        assert_eq!(
            decoded(gm, monarch),
            decoded("general_midi", general_midi),
            "{monarch}"
        );
    }
    for (main_note, gm_note) in [
        (36, 47),
        (35, 43),
        (33, 41),
        (38, 50),
        (37, 48),
        (24, 36),
        (58, 60),
        (54, 57),
        (52, 61),
        (53, 62),
        (62, 59),
    ] {
        assert_eq!(
            decoded(main, main_note),
            decoded(gm, gm_note),
            "{main_note} vs {gm_note}"
        );
    }
}

#[test]
fn guitar_pro_reads_every_general_midi_note_it_shares_as_the_same_drum() {
    let differ: Vec<u8> = (35..=81)
        .filter(|&note| ![40, 59].contains(&note))
        .filter(|&note| decoded("guitar_pro", note) != decoded("general_midi", note))
        .collect();
    assert_eq!(differ, Vec::<u8>::new());
}

#[test]
fn abbey_road_modern_kits_share_their_drums() {
    let white = "ni_abbeyroad_modern";
    let sparkle = "ni_abbeyroad_modern_sparkle";
    for note in [36, 38, 42, 46, 47, 49, 51, 59, 80] {
        assert_eq!(decoded(white, note), decoded(sparkle, note), "note {note}");
    }
}

#[test]
fn room_sound_ballou_is_named_for_volume_2() {
    let b = Catalog::builtin();
    let ballou = b.get("roomsound_ballou").unwrap();
    assert!(ballou.full_name().unwrap().ends_with("Vol. 2"));
    assert!(
        ballou.display_name().ends_with("Vol. 2"),
        "{}",
        ballou.display_name()
    );
}

#[test]
fn room_sound_ballou_vol1_is_named_for_volume_1() {
    let b = Catalog::builtin();
    let ballou = b.get("roomsound_ballou_vol1").unwrap();
    assert!(ballou.full_name().unwrap().ends_with("Vol. 1"));
    assert!(
        ballou.display_name().ends_with("Vol. 1"),
        "{}",
        ballou.display_name()
    );
}

#[test]
fn every_engine_file_is_builtin() {
    let dir = concat!(env!("CARGO_MANIFEST_DIR"), "/../../engines");
    let mut stems: Vec<String> = std::fs::read_dir(dir)
        .unwrap()
        .filter_map(|e| {
            let path = e.unwrap().path();
            (path.extension()? == "toml").then(|| path.file_stem()?.to_str().map(str::to_owned))?
        })
        .collect();
    stems.sort_unstable();
    assert!(Catalog::builtin()
        .ids()
        .eq(stems.iter().map(String::as_str)));
}
