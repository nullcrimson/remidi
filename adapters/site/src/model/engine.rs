use std::collections::HashSet;

use midiremap_kit::{
    canon::{Canon, Family},
    engine::{Drum, EngineMap},
};
use midiremap_note::Note;

use super::{
    links::{EngineLink, PairLink, Route},
    pair::default_mapping,
    rows::{by_family, EngineRow, FamilyGroup, NoteRole},
};
use crate::address::StaticPage;

/// How many conversions an engine page offers beside its Convert buttons.
const OFFERED: usize = 4;

pub struct EnginePage {
    pub engine: EngineLink,
    pub total: usize,
    /// The first note that starts the engine's own grooves, when it has such keys.
    pub grooves_from: Option<Note>,
    /// The notes of the drums a groove uses most, as the converter writes them.
    pub core: Vec<Drum>,
    pub groups: Vec<FamilyGroup<EngineRow>>,
    /// The conversions from this engine that its page offers first.
    pub offered: Vec<PairLink>,
    pub pairs_from: Vec<PairLink>,
    pub pairs_to: Vec<PairLink>,
}

impl EnginePage {
    /// This page, as routing sees it.
    pub fn page(&self) -> StaticPage {
        StaticPage::Engine(self.engine.href())
    }

    /// Whether any note plays a drum that already has its main note.
    pub fn has_extra(&self) -> bool {
        self.groups
            .iter()
            .flat_map(|g| &g.rows)
            .any(|r| r.role == NoteRole::Extra)
    }
}

fn engine_row(map: &EngineMap, d: Drum) -> (Family, EngineRow) {
    let role = if map.encode(d.entry.canon()) == Some(d.note) {
        NoteRole::Main
    } else {
        NoteRole::Extra
    };
    (d.entry.family(), EngineRow { cell: d, role })
}

fn family_groups(map: &EngineMap) -> Vec<FamilyGroup<EngineRow>> {
    by_family(map.source_notes().into_iter().map(|d| engine_row(map, d)))
}

/// The notes the converter writes for the core drums on this engine, each note once; a
/// drum the engine plays only on another drum is left out, but for one it lands on by match,
/// such as a tom or a cymbal spread onto another, so every tom and cymbal the core kit plays on
/// shows.
fn core_notes(map: &EngineMap) -> Vec<Drum> {
    let mut shown = HashSet::new();
    let mapping = default_mapping(EngineMap::core_kit(), map);
    Canon::CORE_KIT
        .iter()
        .filter_map(|&canon| {
            let r = mapping.resolve_canon(canon);
            let shown = !r.moves_to_other_drum() || mapping.matched_drum(canon).is_some();
            r.played().filter(|_| shown)
        })
        .filter(|&(_, note)| shown.insert(note))
        .map(|(canon, note)| Drum::new(note, canon))
        .collect()
}

pub(super) fn engine_page(map: &EngineMap, routes: &[Route], targets: &[&EngineMap]) -> EnginePage {
    let links = |touches: &dyn Fn(&Route) -> bool| -> Vec<PairLink> {
        routes
            .iter()
            .filter(|r| touches(r))
            .map(|(s, t)| PairLink::of(s, t))
            .collect()
    };
    EnginePage {
        engine: EngineLink::of(map),
        total: map.source_notes().len(),
        grooves_from: map.grooves_from(),
        core: core_notes(map),
        groups: family_groups(map),
        offered: targets
            .iter()
            .filter(|t| t.id() != map.id())
            .take(OFFERED)
            .map(|t| PairLink::of(map, t))
            .collect(),
        pairs_from: links(&|(s, _)| s.id() == map.id()),
        pairs_to: links(&|(_, t)| t.id() == map.id()),
    }
}
