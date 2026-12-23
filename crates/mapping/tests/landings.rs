use midiremap_kit::{canon::k, engine::Catalog};
use midiremap_mapping::{resolve_on, Mapping, MissingDrums, Outcome, Overrides};
use MissingDrums::{Drop, Nearest};

const NO_EDITS: &str = r#"{"edits":{},"srcEdits":{}}"#;

/// Source, target, the source's notes with the target note each lands on, and the reason.
type Notes = (
    &'static str,
    &'static str,
    &'static [(u8, u8)],
    &'static str,
);

/// Where notes land with missing drums on the nearest one.
#[rustfmt::skip]
const NOTES: &[Notes] = &[
    ("general_midi", "ezdrummer", &[(46, 25)], "the main open hat is Open 2"),
    ("general_midi", "mt_power", &[(46, 46)], "open, not half open"),
    ("general_midi", "ni_abbeyroad_modern", &[(46, 80)], "fully open"),
    ("general_midi", "ni_abbeyroad_modern_sparkle", &[(46, 80)], "fully open"),
    ("general_midi", "ugritone", &[(46, 32)], "wide open"),
    ("general_midi", "spectre_ele_masterkit", &[(46, 58)], "shank open 4"),
    ("general_midi", "bogren_trivium", &[(46, 45)], "open 3, as its General MIDI preset plays it"),
    ("general_midi", "mixwave_duplantier", &[(46, 83)], "open 5, as its General MIDI preset plays it"),
    ("general_midi", "mixwave_duplantier2", &[(46, 46)], "edge open 3"),
    ("general_midi", "hertz2", &[(42, 42), (46, 27)], "the closed tip, not its choke"),
    ("general_midi", "superior_drummer3", &[(49, 49), (57, 57), (52, 52), (55, 55)], "its own notes, two crashes that sound apart in the default kit"),
    ("general_midi", "ezdrummer", &[(49, 49), (57, 57), (52, 86), (55, 55)], "the china on the third crash of the default kit"),
    ("general_midi", "ezdrummer2", &[(49, 49), (57, 57), (52, 52), (55, 55)], "its own notes"),
    ("general_midi", "ezx_metal_mania", &[(49, 49), (57, 57)], "its own notes"),
    ("ezdrummer", "superior_drummer3", &[(49, 49), (50, 50), (57, 57), (58, 58)], "the crashes the two plugins share, choked too"),
    ("general_midi", "superior_drummer3", &[(51, 51)], "the ride, not cymbal 3's crash on 29"),
    ("general_midi", "bfd3", &[(50, 38), (48, 35), (47, 35), (45, 35), (43, 31), (41, 31)], "tom slots its default kit fills"),
    ("bogren_krimh", "ggd_halpern", &[(46, 54)], "open 2, as its General MIDI map plays it"),
    ("bogren_krimh", "ggd_halpern_ggd", &[(46, 52)], "open 2, as its General MIDI map plays it"),
    ("bogren_krimh", "ggd_invasion", &[(50, 45), (46, 46)], "the tip open hat counts its steps from Krimh's main"),
    ("ggd_invasion", "addictive_drums2", &[(46, 55)], "open B"),
    ("ggd_invasion", "mixwave_duplantier2", &[(45, 78), (46, 46), (47, 46)], "open levels keep their order"),
    ("ggd_invasion", "bogren_krimh", &[(45, 45), (46, 46), (47, 47)], "open levels keep their order"),
    ("ggd_invasion", "mixwave_mangini", &[(45, 78), (46, 46)], "open levels keep their order"),
    ("ggd_invasion", "guitar_pro", &[(45, 92), (46, 46), (47, 46)], "the lowest level reaches the half-open hat"),
    ("ezdrummer2", "ggd_invasion", &[(46, 46), (26, 47)], "open levels keep their order"),
    ("addictive_drums2", "ezdrummer", &[(54, 24), (55, 25), (56, 26), (57, 60)], "each rung takes a step of its own"),
    ("superior_drummer3", "addictive_drums2", &[(64, 54), (24, 54), (25, 55), (26, 56), (60, 57), (17, 57)], "no rung is skipped"),
    ("superior_drummer3", "addictive_drums2", &[(120, 58), (121, 58), (122, 58), (123, 58), (124, 58)], "bell rungs stay on the one bell rung"),
    ("superior_drummer3", "fotis_benardo", &[(13, 54), (14, 46), (15, 49), (16, 49), (17, 49)], "tip rungs count among every rung"),
];

/// Source, target, what becomes of missing drums, the source's drums with the target note each
/// lands on, and the reason.
type Drums = (
    &'static str,
    &'static str,
    MissingDrums,
    &'static [(&'static str, Option<u8>)],
    &'static str,
);

#[rustfmt::skip]
const DRUMS: &[Drums] = &[
    ("guitar_pro", "ggd_bennygreb", Nearest, &[("hat.open2", Some(50))], "a level the source does not play lands by its side of the main"),
    ("guitar_pro", "ggd_bennygreb", Drop, &[("hat.closed", Some(43)), ("hat.open1", Some(48)), ("hat.open2", Some(50)), ("hat.pedal", Some(53))], "the same hat stands in even when missing drums are left out"),
    ("guitar_pro", "bogren_krimh", Nearest, &[("tom.rack1.hit", Some(33)), ("tom.rack2.hit", Some(34)), ("tom.rack3.hit", Some(34)), ("tom.rack4.hit", Some(37)), ("tom.floor1.hit", Some(35)), ("tom.floor2.hit", Some(36))], "toms spread over every tom"),
    ("guitar_pro", "bogren_krimh", Drop, &[("tom.rack1.hit", Some(33)), ("tom.rack2.hit", Some(34)), ("tom.rack3.hit", None), ("tom.rack4.hit", None), ("tom.floor1.hit", Some(37)), ("tom.floor2.hit", Some(35))], "Drop keeps toms on their names"),
    ("alesis_command", "ggd_numetal_ggd", Nearest, &[("crash.1.hit", Some(58)), ("crash.2.hit", Some(61))], "crashes spread over crashes 2 and 3"),
    ("alesis_command", "ggd_numetal_ggd", Drop, &[("crash.1.hit", None), ("crash.2.hit", Some(58))], "Drop keeps a cymbal on its name and leaves out one the target lacks"),
    ("drumforge_greiner", "bfd3", Nearest, &[("china.1.hit", Some(74)), ("china.2.hit", Some(77)), ("splash.1.hit", Some(79)), ("stack.1.hit", Some(72))], "crashes 3, 4 and 5, china first, then splash; none is left for the stack"),
    ("bfd3", "addictive_drums2", Nearest, &[("crash.1.bell", Some(85))], "ride 2's bell; ride 1's plays BFD3's own ride bell"),
    ("mixwave_duplantier", "general_midi", Nearest, &[("stack.2.hit", Some(52))], "the Babar stack plays on the first china"),
];

fn mapping(src: &str, tgt: &str, edits: &str, missing: MissingDrums) -> Mapping<'static> {
    let catalog = Catalog::shared();
    let overrides: Overrides = serde_json::from_str(edits).unwrap();
    Mapping::new(
        catalog.get(src).unwrap(),
        catalog.get(tgt).unwrap(),
        &overrides,
        missing,
    )
}

fn note_lands(m: &Mapping, note: u8) -> Option<u8> {
    let (_, outcome) = m.played().find(|(n, _)| n.get() == note)?;
    outcome.note().map(|n| n.get())
}

fn drum_lands(m: &Mapping, key: &str) -> Option<u8> {
    m.resolve_canon(k(key)).note().map(|n| n.get())
}

#[test]
fn every_note_lands_where_the_table_says() {
    for &(src, tgt, notes, why) in NOTES {
        let m = mapping(src, tgt, NO_EDITS, Nearest);
        for &(note, want) in notes {
            assert_eq!(
                note_lands(&m, note),
                Some(want),
                "{src} {note} on {tgt}: {why}"
            );
        }
    }
}

#[test]
fn every_drum_lands_where_the_table_says() {
    for &(src, tgt, missing, drums, why) in DRUMS {
        let m = mapping(src, tgt, NO_EDITS, missing);
        for &(drum, want) in drums {
            assert_eq!(drum_lands(&m, drum), want, "{src} {drum} on {tgt}: {why}");
        }
    }
}

/// Source, target, the one edit of a target note, and the drums that must land as listed under it.
type Edited = (
    &'static str,
    &'static str,
    &'static str,
    &'static [(&'static str, u8)],
    &'static str,
);

#[rustfmt::skip]
const EDITED: &[Edited] = &[
    ("general_midi", "ggd_invasion", "hat.open1", &[("hat.open1", 100)], "an edit wins over the main open hat"),
    ("ezdrummer2", "ggd_invasion", "hat.open3", &[("hat.open3", 100), ("hat.open2", 47), ("hat.open4", 47)], "it moves no other row"),
    ("bfd3", "mixwave_holland", "hat.open3.edge", &[("hat.open2.tip", 79), ("hat.open3.tip", 79)], "it moves no source open hat landing on the edited row"),
    ("superior_drummer3", "addictive_drums2", "hat.loose", &[("hat.loose.edge", 54)], "it moves no source loose hat landing on the edited row"),
    ("guitar_pro", "bogren_krimh", "tom.floor1.hit", &[("tom.floor1.hit", 100), ("tom.rack4.hit", 37)], "a moved tom keeps the user's note, and none landing on its name moves"),
    ("alesis_command", "ggd_numetal_ggd", "crash.2.hit", &[("crash.2.hit", 100), ("crash.1.hit", 58)], "a moved cymbal keeps the user's note, and none landing on its name moves"),
];

#[test]
fn an_edit_moves_only_its_own_row() {
    for &(src, tgt, edited, drums, why) in EDITED {
        let edits = format!(r#"{{"edits":{{"{edited}":100}},"srcEdits":{{}}}}"#);
        let m = mapping(src, tgt, &edits, Nearest);
        for &(drum, want) in drums {
            assert_eq!(
                drum_lands(&m, drum),
                Some(want),
                "{src} {drum} on {tgt} with {edited} edited: {why}"
            );
        }
    }
}

#[test]
fn a_moved_tom_the_target_has_lands_directly_on_its_spread_tom() {
    let m = mapping("guitar_pro", "bogren_krimh", NO_EDITS, Nearest);
    let floor1 = m.resolve_canon(k("tom.floor1.hit"));
    assert!(
        matches!(floor1, Outcome::Direct(l) if l.plays() == k("tom.floor2.hit")),
        "{floor1:?}"
    );
}

#[test]
fn a_source_note_edited_onto_a_tom_the_source_lacks_walks_the_nearest_tom() {
    let edits = r#"{"edits":{},"srcEdits":{"45":"tom.rack5.hit"}}"#;
    let m = mapping("guitar_pro", "bogren_krimh", edits, Nearest);
    let krimh = Catalog::shared().get("bogren_krimh").unwrap();
    assert_eq!(
        note_lands(&m, 45),
        resolve_on(krimh, k("tom.rack5.hit"), Nearest)
            .note()
            .map(|n| n.get())
    );
}

#[test]
fn the_babar_stack_plays_on_the_first_stack() {
    let m = mapping(
        "mixwave_duplantier",
        "mixwave_duplantier2",
        NO_EDITS,
        Nearest,
    );
    let d2 = Catalog::shared().get("mixwave_duplantier2").unwrap();
    assert_eq!(
        m.resolve_canon(k("stack.2.hit")).note(),
        d2.encode(k("stack.1.hit"))
    );
}

#[test]
fn the_preview_shows_the_source_open_hat_on_the_targets_main_open_hat() {
    let rows = mapping("general_midi", "ezdrummer", NO_EDITS, Nearest).preview();
    let open: Vec<(String, Vec<u8>, Option<u8>)> = rows
        .iter()
        .filter(|r| r.entry.canon().rung().is_some())
        .map(|r| {
            (
                r.entry.canon().to_string(),
                r.src_notes.iter().map(|n| n.get()).collect(),
                r.outcome.note().map(|n| n.get()),
            )
        })
        .collect();
    assert_eq!(open, [("hat.open1".to_owned(), vec![46], Some(25))]);
}
