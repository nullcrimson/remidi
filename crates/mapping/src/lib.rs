//! One engine pair: where every note of the source and every drum lands on the target, under the
//! visitor's settings and edits.
//!
//! The modules use each other in one order, lowest first, held by review:
//!
//! - `settings`, `outcome` and `overrides` use no other module;
//! - `chain` uses `settings` and `outcome`: the stand-ins a drum may walk to;
//! - `route` uses `chain` and `settings`;
//! - `drums` uses `route` and what it uses;
//! - [`Mapping`], here, uses all of them, and `preview` uses it.

#![warn(unreachable_pub)]

mod chain;
mod drums;
mod outcome;
mod overrides;
mod preview;
mod route;
mod settings;

#[cfg(test)]
mod proofs;

use std::collections::{BTreeMap, HashMap, HashSet};

use midiremap_kit::{canon::Canon, engine::EngineMap};
use midiremap_note::Note;

pub use self::{
    chain::resolve_on,
    outcome::{Landing, Outcome, StandIn},
    overrides::Overrides,
    preview::VoicePlan,
    settings::{MissingDrums, MissingDrumsParseError, Unrecognized, UnrecognizedParseError},
};
use self::{drums::DrumTable, route::Routes};

/// A note the source does not recognize, kept unchanged on its number, where it `plays` the
/// target drum on that number, if any.
#[derive(Debug, PartialEq, Eq, Clone, Copy)]
pub struct Kept {
    pub note: Note,
    pub plays: Option<Canon>,
}

/// Where a source note plays on the target: on the note of the drum it decodes to, or
/// kept, when the source does not recognize it and the mapping keeps such notes.
#[derive(Debug, PartialEq, Eq, Clone, Copy)]
pub enum Destination {
    Drum { canon: Canon, note: Note },
    Kept(Kept),
}

impl Destination {
    pub fn note(&self) -> Note {
        match *self {
            Self::Drum { note, .. } | Self::Kept(Kept { note, .. }) => note,
        }
    }
}

/// A source and a target engine with overrides applied: the one product every conversion,
/// preview, rack and pair page reads, holding where each source note and each drum lands.
pub struct Mapping<'a> {
    source: &'a EngineMap,
    target: &'a EngineMap,
    missing: MissingDrums,
    routes: Routes,
    edited: HashSet<Note>,
    notes: [Option<Outcome>; Note::COUNT],
    drums: DrumTable,
    on_target: [Option<Canon>; Note::COUNT],
    unrecognized: Unrecognized,
}

type Decoding = HashMap<Note, Canon>;

impl<'a> Mapping<'a> {
    pub fn new(
        src: &'a EngineMap,
        tgt: &'a EngineMap,
        overrides: &Overrides,
        missing: MissingDrums,
    ) -> Self {
        let routes = Routes::new(src, tgt, missing);
        let drums = DrumTable::compile(&routes, src, tgt, &overrides.edits, missing);
        let decode = decoding(src, overrides);
        Self {
            source: src,
            target: tgt,
            missing,
            routes,
            edited: overrides.src_edits.keys().copied().collect(),
            notes: Note::ALL.map(|note| decode.get(&note).map(|&canon| drums.get(canon))),
            drums,
            on_target: Note::ALL.map(|note| drum_on(tgt, overrides, note)),
            unrecognized: Unrecognized::default(),
        }
    }

    /// The same mapping, with `unrecognized` deciding what happens to the notes the source
    /// layout does not recognize.
    #[must_use]
    pub fn with_unrecognized(self, unrecognized: Unrecognized) -> Self {
        Self {
            unrecognized,
            ..self
        }
    }

    pub fn source(&self) -> &'a EngineMap {
        self.source
    }

    pub fn target(&self) -> &'a EngineMap {
        self.target
    }

    /// The source notes the overrides reassign or unassign.
    pub(crate) fn edited(&self) -> &HashSet<Note> {
        &self.edited
    }

    /// Where the drum `note` decodes to lands; `None` when the source does not recognize the
    /// note.
    pub fn get(&self, note: Note) -> Option<Outcome> {
        self.notes[note.index()]
    }

    /// Every source note the source recognizes, ascending, with where its drum lands.
    pub fn played(&self) -> impl Iterator<Item = (Note, Outcome)> + '_ {
        Note::ALL
            .into_iter()
            .filter_map(|note| self.get(note).map(|outcome| (note, outcome)))
    }

    /// Where `note` plays, or `None` when nothing plays it: its drum is dropped, or the source
    /// does not recognize it and the mapping removes such notes.
    pub fn destination(&self, note: Note) -> Option<Destination> {
        match self.get(note) {
            Some(Outcome::Direct(landing)) => Some(Destination::Drum {
                canon: landing.canon(),
                note: landing.note(),
            }),
            Some(fallback @ Outcome::Fallback(s)) => Some(Destination::Drum {
                canon: fallback.canon(),
                note: s.note(),
            }),
            Some(Outcome::Dropped { .. }) => None,
            None => self.kept(note).map(Destination::Kept),
        }
    }

    /// How `note` is kept when the source does not recognize it: on its number, playing the
    /// target drum there, when the mapping keeps such notes; `None` when it removes them.
    pub fn kept(&self, note: Note) -> Option<Kept> {
        self.unrecognized.keeps().then(|| Kept {
            note,
            plays: self.target_drum_on(note),
        })
    }

    /// The target drum that plays on `note`: the drum a target edit puts there (of two, the
    /// first in drum order), else the drum the target as it ships plays there, also when an
    /// edit moved that drum to another note.
    fn target_drum_on(&self, note: Note) -> Option<Canon> {
        self.on_target[note.index()]
    }

    pub fn resolve_canon(&self, canon: Canon) -> Outcome {
        self.drums.get(canon)
    }

    /// Where every drum lands with no target edits: the same routes over the target as it
    /// ships.
    pub(crate) fn unedited(&self) -> DrumTable {
        DrumTable::compile(
            &self.routes,
            self.source,
            self.target,
            &BTreeMap::new(),
            self.missing,
        )
    }

    /// The target drum `canon` lands on by matching the source's, rather than by walking its
    /// chain: for an open main hi-hat, the opening of the target that matches the opening of
    /// the source, when both name their normal open hat; under [`MissingDrums::Nearest`], the
    /// same stroke on the target drum a spread moves it to.
    pub fn matched_drum(&self, canon: Canon) -> Option<Canon> {
        self.routes.of(canon).matched_drum(canon)
    }

    /// Each drum some source note decodes to, edits applied, with those notes ascending.
    pub(crate) fn played_drums(&self) -> HashMap<Canon, Vec<Note>> {
        let mut played: HashMap<Canon, Vec<Note>> = HashMap::new();
        for (note, outcome) in self.played() {
            played.entry(outcome.canon()).or_default().push(note);
        }
        played
    }

    /// The drums the source plays that nothing on the target plays, each once, in no order.
    pub fn dropped_drums(&self) -> impl Iterator<Item = Canon> + '_ {
        self.played_drums()
            .into_keys()
            .filter(|&canon| matches!(self.resolve_canon(canon), Outcome::Dropped { .. }))
    }
}

fn drum_on(tgt: &EngineMap, overrides: &Overrides, note: Note) -> Option<Canon> {
    overrides
        .edits
        .iter()
        .find_map(|(&canon, &edited)| (edited == note).then_some(canon))
        .or_else(|| tgt.decode(note))
}

fn decoding(src: &EngineMap, overrides: &Overrides) -> Decoding {
    let mut decode: Decoding = src.decodings().collect();
    for (&note, &canon) in &overrides.src_edits {
        match canon {
            Some(canon) => decode.insert(note, canon),
            None => decode.remove(&note),
        };
    }
    decode
}

#[cfg(test)]
mod tests {
    use std::sync::LazyLock;

    use midiremap_kit::{
        canon::{k, Rung},
        engine::Catalog,
    };
    use midiremap_note::n;
    use midiremap_testkit::engine_json;

    use super::*;

    static SRC_MAP: LazyLock<EngineMap> = LazyLock::new(|| {
        engine(
            "src",
            &[(10, "snare1.hit"), (11, "hat.open3"), (12, "kick.main")],
        )
    });
    static TGT_MAP: LazyLock<EngineMap> = LazyLock::new(|| {
        engine(
            "tgt",
            &[(50, "kick.main"), (60, "hat.closed"), (61, "hat.open1")],
        )
    });
    static KIT: LazyLock<EngineMap> =
        LazyLock::new(|| target(&[(36, "kick.main"), (38, "snare1.hit")]));

    fn mapping() -> Mapping<'static> {
        Mapping::new(
            &SRC_MAP,
            &TGT_MAP,
            &Overrides::default(),
            MissingDrums::Nearest,
        )
    }

    fn engine(id: &str, notes: &[(u8, &str)]) -> EngineMap {
        EngineMap::from_json(&engine_json(id, notes).to_string()).unwrap()
    }

    fn target(notes: &[(u8, &str)]) -> EngineMap {
        engine("t", notes)
    }

    #[test]
    fn a_silent_crash_bell_follows_its_spread_hit_only_in_nearest() {
        let src = engine(
            "s",
            &[
                (40, "crash.1.hit"),
                (41, "crash.2.hit"),
                (42, "crash.2.belltip"),
            ],
        );
        let tgt = target(&[(60, "crash.1.hit"), (62, "crash.3.hit")]);
        let map = |mode| Mapping::new(&src, &tgt, &Overrides::default(), mode);
        let bell = k("crash.2.belltip");
        let near = map(MissingDrums::Nearest);
        assert_eq!(
            near.resolve_canon(bell).played(),
            Some((k("crash.3.hit"), n(62)))
        );
        assert_eq!(map(MissingDrums::Drop).resolve_canon(bell).played(), None);
    }

    #[test]
    fn a_silent_china_bell_follows_the_china_hit_but_a_standalone_bell_does_not() {
        let src = engine(
            "s",
            &[
                (40, "china.1.hit"),
                (41, "china.1.bell"),
                (42, "bell.1.hit"),
            ],
        );
        let tgt = target(&[(60, "crash.1.hit")]);
        let near = Mapping::new(&src, &tgt, &Overrides::default(), MissingDrums::Nearest);
        assert_eq!(
            near.get(n(41)).unwrap().played(),
            Some((k("crash.1.hit"), n(60)))
        );
        assert_eq!(near.get(n(42)).unwrap().played(), None);
    }

    fn openings(map: &EngineMap) -> Vec<Canon> {
        let mut played: Vec<Canon> = map
            .drums()
            .iter()
            .map(|d| d.entry.canon())
            .filter(|c| c.rung().is_some())
            .collect();
        played.sort();
        played.dedup();
        played
    }

    fn named_pairs() -> Vec<(&'static EngineMap, &'static EngineMap, Mapping<'static>)> {
        let catalog = Catalog::shared();
        let named: Vec<&EngineMap> = catalog
            .engines()
            .filter(|m| m.hat_ladder().is_some())
            .collect();
        named
            .iter()
            .flat_map(|&src| named.iter().map(move |&tgt| (src, tgt)))
            .map(|(src, tgt)| {
                let mapping = Mapping::new(src, tgt, &Overrides::default(), MissingDrums::Nearest);
                (src, tgt, mapping)
            })
            .collect()
    }

    fn plays_in_zone(tgt: &EngineMap, canon: Canon) -> bool {
        let plays_level_in = |zone| {
            openings(tgt)
                .iter()
                .any(|c| matches!(c.rung(), Some((Rung::Level(_), z)) if z == zone))
        };
        tgt.hat_ladder().is_some() && canon.rung().is_some_and(|(_, zone)| plays_level_in(zone))
    }

    #[test]
    fn a_rung_lands_exactly_in_its_zone_on_a_target_playing_a_level_in_that_zone() {
        for (src, tgt, mapping) in named_pairs() {
            for canon in openings(src).into_iter().filter(|&c| plays_in_zone(tgt, c)) {
                let outcome = mapping.resolve_canon(canon);
                let zone = outcome.played().and_then(|(c, _)| c.rung()).map(|(_, z)| z);
                assert!(
                    matches!(outcome, Outcome::Direct(_)) && zone == canon.rung().map(|(_, z)| z),
                    "{} -> {}: {canon} {outcome:?}",
                    src.id(),
                    tgt.id()
                );
            }
        }
    }

    #[test]
    fn every_main_open_hat_lands_on_the_targets_main_open_hat() {
        for (src, tgt, mapping) in named_pairs() {
            let (from, to) = (src.hat_ladder().unwrap(), tgt.hat_ladder().unwrap());
            let (from_main, to_main) = (Rung::Level(from.main()), Rung::Level(to.main()));
            let mains = openings(src)
                .into_iter()
                .filter(|c| c.rung().is_some_and(|(r, _)| r == from_main))
                .filter(|c| tgt.encode(c.at_rung(to_main)).is_some());
            for canon in mains {
                assert_eq!(
                    mapping.resolve_canon(canon).played().map(|(c, _)| c),
                    Some(canon.at_rung(to_main)),
                    "{} -> {}: {canon}",
                    src.id(),
                    tgt.id()
                );
            }
        }
    }

    #[test]
    fn a_more_open_source_hat_never_lands_less_open() {
        for (src, tgt, mapping) in named_pairs() {
            let mut landed: Vec<_> = openings(src)
                .into_iter()
                .filter_map(|c| {
                    let (rung, zone) = c.rung()?;
                    let (played, _) = mapping.resolve_canon(c).played()?;
                    Some((zone, rung, played.rung()?.0))
                })
                .collect();
            landed.sort();
            let flipped = landed
                .windows(2)
                .find(|w| w[0].0 == w[1].0 && w[0].2 > w[1].2);
            assert_eq!(flipped, None, "{} -> {}", src.id(), tgt.id());
        }
    }

    fn onto(tgt: &EngineMap, missing: MissingDrums) -> Mapping<'_> {
        Mapping::new(tgt, tgt, &Overrides::default(), missing)
    }

    fn kick_and_snare_edited(edits: &str) -> Mapping<'static> {
        Mapping::new(
            &KIT,
            &KIT,
            &serde_json::from_str(edits).unwrap(),
            MissingDrums::Nearest,
        )
    }

    fn kick_on(note: u8) -> Option<Outcome> {
        Some(Outcome::Direct(Landing::itself(k("kick.main"), n(note))))
    }

    #[test]
    fn target_override_beats_base() {
        let mapping = kick_and_snare_edited(r#"{"edits":{"kick.main":35},"srcEdits":{}}"#);
        assert_eq!(mapping.resolve_canon(k("kick.main")).note(), Some(n(35)));
    }

    #[test]
    fn target_override_leaves_other_drums_on_the_base() {
        let mapping = kick_and_snare_edited(r#"{"edits":{"kick.main":35},"srcEdits":{}}"#);
        assert_eq!(mapping.resolve_canon(k("snare1.hit")).note(), Some(n(38)));
    }

    #[test]
    fn source_override_with_null_canon_unassigns_the_note() {
        let mapping =
            kick_and_snare_edited(r#"{"edits":{},"srcEdits":{"36":null,"40":"kick.main"}}"#);
        assert_eq!(mapping.get(n(36)), None);
    }

    #[test]
    fn source_override_assigns_a_new_note_alongside_an_unassigned_one() {
        let mapping =
            kick_and_snare_edited(r#"{"edits":{},"srcEdits":{"36":null,"40":"kick.main"}}"#);
        assert_eq!(mapping.get(n(40)), kick_on(36));
    }

    #[test]
    fn source_override_rescues_a_note() {
        let mapping = kick_and_snare_edited(r#"{"edits":{},"srcEdits":{"99":"kick.main"}}"#);
        assert_eq!(mapping.get(n(99)), kick_on(36));
    }

    #[test]
    fn source_override_leaves_a_base_note_mapped() {
        let mapping = kick_and_snare_edited(r#"{"edits":{},"srcEdits":{"99":"kick.main"}}"#);
        assert_eq!(mapping.get(n(36)), kick_on(36));
    }

    #[test]
    fn source_override_leaves_another_note_unmapped() {
        let mapping = kick_and_snare_edited(r#"{"edits":{},"srcEdits":{"99":"kick.main"}}"#);
        assert_eq!(mapping.get(n(50)), None);
    }

    #[test]
    fn drop_keeps_a_same_drum_articulation_fallback() {
        let tgt = target(&[(38, "snare1.hit")]);
        let canon = k("snare1.rimshot");
        let expected = Outcome::Fallback(StandIn::new(canon, canon, k("snare1.hit"), n(38)));
        assert_eq!(
            onto(&tgt, MissingDrums::Drop).resolve_canon(canon),
            expected
        );
    }

    #[test]
    fn nearest_keeps_a_same_drum_articulation_fallback() {
        let tgt = target(&[(38, "snare1.hit")]);
        let canon = k("snare1.rimshot");
        let expected = Outcome::Fallback(StandIn::new(canon, canon, k("snare1.hit"), n(38)));
        assert_eq!(
            onto(&tgt, MissingDrums::Nearest).resolve_canon(canon),
            expected
        );
    }

    #[test]
    fn nearest_plays_a_swap_on_another_drum() {
        let tgt = target(&[(49, "crash.1.hit")]);
        let canon = k("china.1.hit");
        assert_eq!(
            onto(&tgt, MissingDrums::Nearest).resolve_canon(canon),
            Outcome::Fallback(StandIn::new(canon, canon, k("crash.1.hit"), n(49)))
        );
    }

    #[test]
    fn drop_leaves_out_a_swap_that_nearest_plays() {
        let tgt = target(&[(49, "crash.1.hit")]);
        let canon = k("china.1.hit");
        assert_eq!(
            onto(&tgt, MissingDrums::Drop).resolve_canon(canon),
            Outcome::Dropped {
                canon,
                other_drum: true
            }
        );
    }

    #[test]
    fn nearest_keeps_the_same_drum_before_another() {
        let tgt = target(&[(40, "snare1.rimshot"), (41, "snare2.hit")]);
        let canon = k("snare2.rimshot");
        assert_eq!(
            onto(&tgt, MissingDrums::Nearest)
                .resolve_canon(canon)
                .note(),
            Some(n(41))
        );
    }

    #[test]
    fn drop_keeps_the_same_drum_before_another() {
        let tgt = target(&[(40, "snare1.rimshot"), (41, "snare2.hit")]);
        let canon = k("snare2.rimshot");
        assert_eq!(
            onto(&tgt, MissingDrums::Drop).resolve_canon(canon).note(),
            Some(n(41))
        );
    }

    #[test]
    fn drop_never_plays_another_drum_on_any_builtin_target() {
        let catalog = Catalog::builtin();
        for id in catalog.ids() {
            let tgt = catalog.get(id).unwrap();
            let nearest = onto(tgt, MissingDrums::Nearest);
            let dropping = onto(tgt, MissingDrums::Drop);
            for &canon in Canon::all() {
                let near = nearest.resolve_canon(canon);
                let drop = dropping.resolve_canon(canon);
                if let Outcome::Fallback(s) = drop {
                    let stand_in = s.stand_in();
                    assert!(canon.same_drum(stand_in), "{id}: {canon} -> {stand_in}");
                }
                match near {
                    Outcome::Direct(_) => assert_eq!(drop, near, "{id}: {canon}"),
                    Outcome::Dropped { .. } => assert_eq!(drop, near, "{id}: {canon}"),
                    Outcome::Fallback(s) => {
                        if canon.same_drum(s.stand_in()) {
                            assert_eq!(drop, near, "{id}: {canon}");
                        }
                    }
                }
            }
        }
    }

    #[test]
    fn an_engine_resolves_a_drum_as_a_mapping_without_overrides_does() {
        let catalog = Catalog::builtin();
        for map in catalog.engines() {
            for missing in [MissingDrums::Nearest, MissingDrums::Drop] {
                let mapping = onto(map, missing);
                let unplayed_opening = |canon: Canon| {
                    canon.rung().is_some()
                        && map.hat_ladder().is_some()
                        && map.encode(canon).is_none()
                };
                for &canon in Canon::all().iter().filter(|&&c| !unplayed_opening(c)) {
                    assert_eq!(
                        mapping.resolve_canon(canon),
                        resolve_on(map, canon, missing),
                        "{}: {canon}",
                        map.id()
                    );
                }
            }
        }
    }

    #[test]
    fn a_target_edit_plays_its_note_under_drop() {
        let src = target(&[(60, "china.1.hit")]);
        let tgt = target(&[(49, "crash.1.hit")]);
        let ov: Overrides =
            serde_json::from_str(r#"{"edits":{"china.1.hit":55},"srcEdits":{}}"#).unwrap();
        let mapping = Mapping::new(&src, &tgt, &ov, MissingDrums::Drop);
        assert_eq!(
            mapping.get(n(60)),
            Some(Outcome::Direct(Landing::itself(k("china.1.hit"), n(55))))
        );
    }

    #[test]
    fn a_target_edit_is_not_a_move_to_another_drum_under_drop() {
        let src = target(&[(60, "china.1.hit")]);
        let tgt = target(&[(49, "crash.1.hit")]);
        let ov: Overrides =
            serde_json::from_str(r#"{"edits":{"china.1.hit":55},"srcEdits":{}}"#).unwrap();
        let mapping = Mapping::new(&src, &tgt, &ov, MissingDrums::Drop);
        assert!(!mapping
            .resolve_canon(k("china.1.hit"))
            .moves_to_other_drum());
    }

    static SWAP_SRC: LazyLock<EngineMap> = LazyLock::new(|| target(&[(1, "kick.main")]));
    static SWAP_TGT: LazyLock<EngineMap> =
        LazyLock::new(|| target(&[(36, "kick.main"), (38, "snare1.hit"), (49, "crash.1.hit")]));

    fn swap_mapping(missing: MissingDrums) -> Mapping<'static> {
        Mapping::new(&SWAP_SRC, &SWAP_TGT, &Overrides::default(), missing)
    }

    #[test]
    fn a_china_without_a_china_moves_to_another_drum_under_nearest() {
        let mapping = swap_mapping(MissingDrums::Nearest);
        assert!(mapping
            .resolve_canon(k("china.1.hit"))
            .moves_to_other_drum());
    }

    #[test]
    fn a_second_snare_without_one_moves_to_another_drum_under_nearest() {
        let mapping = swap_mapping(MissingDrums::Nearest);
        assert!(mapping.resolve_canon(k("snare2.hit")).moves_to_other_drum());
    }

    #[test]
    fn a_rimshot_standing_in_with_its_hit_does_not_move_to_another_drum_under_nearest() {
        let mapping = swap_mapping(MissingDrums::Nearest);
        assert!(!mapping
            .resolve_canon(k("snare1.rimshot"))
            .moves_to_other_drum());
    }

    #[test]
    fn a_drum_the_target_has_does_not_move_to_another_drum() {
        let mapping = swap_mapping(MissingDrums::Nearest);
        assert!(!mapping.resolve_canon(k("kick.main")).moves_to_other_drum());
    }

    #[test]
    fn a_percussion_with_no_stand_in_does_not_move_to_another_drum() {
        let mapping = swap_mapping(MissingDrums::Nearest);
        assert!(!mapping
            .resolve_canon(k("perc.cowbell"))
            .moves_to_other_drum());
    }

    #[test]
    fn a_china_without_a_china_moves_to_another_drum_under_drop() {
        let mapping = swap_mapping(MissingDrums::Drop);
        assert!(mapping
            .resolve_canon(k("china.1.hit"))
            .moves_to_other_drum());
    }

    #[test]
    fn a_second_snare_without_one_moves_to_another_drum_under_drop() {
        let mapping = swap_mapping(MissingDrums::Drop);
        assert!(mapping.resolve_canon(k("snare2.hit")).moves_to_other_drum());
    }

    #[test]
    fn a_rimshot_standing_in_with_its_hit_does_not_move_to_another_drum_under_drop() {
        let mapping = swap_mapping(MissingDrums::Drop);
        assert!(!mapping
            .resolve_canon(k("snare1.rimshot"))
            .moves_to_other_drum());
    }

    #[test]
    fn a_mapping_removes_unrecognized_notes_unless_told_to_keep_them() {
        assert_eq!(mapping().destination(n(99)), None);
    }

    #[test]
    fn a_mapping_keeps_unrecognized_notes_when_told_to() {
        let kept = mapping().with_unrecognized(Unrecognized::Keep);
        assert_eq!(
            kept.destination(n(99)),
            Some(Destination::Kept(Kept {
                note: n(99),
                plays: None
            }))
        );
    }

    #[test]
    fn a_kept_note_on_a_target_drum_plays_that_drum() {
        let kept = mapping().with_unrecognized(Unrecognized::Keep);
        assert_eq!(
            kept.destination(n(50)),
            Some(Destination::Kept(Kept {
                note: n(50),
                plays: Some(k("kick.main"))
            }))
        );
    }

    fn edited_onto(edits: &str) -> Mapping<'static> {
        Mapping::new(
            &SRC_MAP,
            &TGT_MAP,
            &serde_json::from_str(edits).unwrap(),
            MissingDrums::Nearest,
        )
    }

    #[test]
    fn the_target_drum_on_a_stock_note_is_the_drum_the_target_plays_there() {
        assert_eq!(mapping().target_drum_on(n(60)), Some(k("hat.closed")));
    }

    #[test]
    fn no_target_drum_is_on_a_note_the_target_leaves_free() {
        assert_eq!(mapping().target_drum_on(n(99)), None);
    }

    #[test]
    fn the_target_drum_on_an_edited_note_is_the_drum_the_edit_puts_there() {
        let mapping = edited_onto(r#"{"edits":{"snare1.hit":50},"srcEdits":{}}"#);
        assert_eq!(mapping.target_drum_on(n(50)), Some(k("snare1.hit")));
    }

    #[test]
    fn of_two_drums_edited_onto_one_note_the_first_in_drum_order_is_on_it() {
        let (first, second) = (k("hat.open1"), k("hat.pedal"));
        let listed = |c| Canon::all().iter().position(|&a| a == c);
        assert!(first < second && listed(first) > listed(second));
        let mapping = edited_onto(r#"{"edits":{"hat.pedal":99,"hat.open1":99},"srcEdits":{}}"#);
        assert_eq!(mapping.target_drum_on(n(99)), Some(first));
    }

    #[test]
    fn a_note_an_edit_moved_its_drum_off_still_names_that_drum() {
        let mapping = edited_onto(r#"{"edits":{"kick.main":99},"srcEdits":{}}"#);
        assert_eq!(mapping.target_drum_on(n(50)), Some(k("kick.main")));
    }

    #[test]
    fn keeping_unrecognized_notes_leaves_their_resolution_unmapped() {
        let kept = mapping().with_unrecognized(Unrecognized::Keep);
        assert_eq!(kept.get(n(99)), None);
    }

    #[test]
    fn a_drum_the_target_has_plays_on_its_note() {
        assert_eq!(
            mapping().get(n(12)),
            Some(Outcome::Direct(Landing::itself(k("kick.main"), n(50))))
        );
    }

    #[test]
    fn fallback_walks_chain() {
        assert_eq!(
            mapping().get(n(11)),
            Some(Outcome::Fallback(StandIn::new(
                k("hat.open3"),
                k("hat.open3"),
                k("hat.open1"),
                n(61)
            )))
        );
    }

    #[test]
    fn an_open_hat_never_plays_closed_under_nearest() {
        let tgt = target(&[(60, "hat.closed")]);
        let canon = k("hat.open3");
        assert_eq!(
            onto(&tgt, MissingDrums::Nearest).resolve_canon(canon),
            Outcome::Dropped {
                canon,
                other_drum: false
            }
        );
    }

    #[test]
    fn an_open_hat_never_plays_closed_under_drop() {
        let tgt = target(&[(60, "hat.closed")]);
        let canon = k("hat.open3");
        assert_eq!(
            onto(&tgt, MissingDrums::Drop).resolve_canon(canon),
            Outcome::Dropped {
                canon,
                other_drum: false
            }
        );
    }

    #[test]
    fn a_muted_conga_plays_the_open_conga_under_drop() {
        let tgt = target(&[(60, "perc.conga.high")]);
        assert_eq!(
            onto(&tgt, MissingDrums::Drop).resolve_canon(k("perc.conga.high.mute")),
            Outcome::Fallback(StandIn::new(
                k("perc.conga.high.mute"),
                k("perc.conga.high.mute"),
                k("perc.conga.high"),
                n(60)
            ))
        );
    }

    #[test]
    fn a_muted_conga_never_plays_another_drum_under_nearest() {
        let tgt = target(&[(60, "perc.bongo.high"), (61, "perc.conga.low")]);
        assert_eq!(
            onto(&tgt, MissingDrums::Nearest).resolve_canon(k("perc.conga.high.mute")),
            Outcome::Dropped {
                canon: k("perc.conga.high.mute"),
                other_drum: false
            }
        );
    }

    #[test]
    fn a_general_midi_bongo_is_dropped_on_a_kit_without_one_even_when_keeping_unrecognized_notes() {
        let catalog = Catalog::builtin();
        let gm = catalog.get("general_midi").unwrap();
        let sd3 = catalog.get("superior_drummer3").unwrap();
        let mapping = Mapping::new(gm, sd3, &Overrides::default(), MissingDrums::Nearest)
            .with_unrecognized(Unrecognized::Keep);
        assert_eq!(
            mapping.get(n(60)),
            Some(Outcome::Dropped {
                canon: k("perc.bongo.high"),
                other_drum: false
            })
        );
        assert_eq!(mapping.destination(n(60)), None);
    }

    #[test]
    fn unmapped_when_source_lacks_note() {
        assert_eq!(mapping().get(n(99)), None);
    }

    #[test]
    fn dropped_when_target_and_chain_empty() {
        assert_eq!(
            mapping().get(n(10)),
            Some(Outcome::Dropped {
                canon: k("snare1.hit"),
                other_drum: false
            })
        );
    }

    #[test]
    fn a_drum_the_source_plays_and_the_target_lacks_is_dropped() {
        let catalog = Catalog::builtin();
        let between = |src: &str, tgt: &str, missing| {
            Mapping::new(
                catalog.get(src).unwrap(),
                catalog.get(tgt).unwrap(),
                &Overrides::default(),
                missing,
            )
            .dropped_drums()
            .count()
        };
        assert!(between("superior_drummer3", "general_midi", MissingDrums::Drop) > 0);
        assert_eq!(
            between("ggd_invasion", "ezdrummer", MissingDrums::Nearest),
            0
        );
    }

    #[test]
    fn resolve_canon_matches_translate_on_decoded_notes() {
        let t = mapping();
        assert_eq!(Some(t.resolve_canon(k("hat.open3"))), t.get(n(11)));
    }
}
