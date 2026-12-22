use std::{
    cmp::Reverse,
    collections::{BTreeMap, BTreeSet},
};

use midiremap_daw::{rack_file, RackFile};
use midiremap_kit::{
    canon::Canon,
    engine::{Drum, EngineMap},
};
use midiremap_mapping::{Mapping, MissingDrums, Outcome, Overrides};
use midiremap_note::Note;

use super::{
    error::BuildError,
    links::{pair_slug, pair_title, Download, EngineLink, PairLink, Route},
    rows::{by_family, FamilyGroup, PairRow},
    tally::Tally,
};
use crate::address::{pair_href, rack_href, Page, SitePath};

/// A target drum that plays source drums it has no exact equivalent for.
pub struct Merge {
    pub target: Drum,
    /// The source drums it plays.
    pub sources: BTreeSet<Canon>,
}

/// What a conversion does to the drums that do not land on their exact equivalent.
pub struct Changes {
    /// The approximated drums by the target note that plays them, the busiest note first.
    pub merges: Vec<Merge>,
    /// The source drums the target has no drum for.
    pub dropped: BTreeSet<Canon>,
}

/// Each approximated source drum with the target note that plays it.
fn approximated<'a, I: IntoIterator<Item = &'a PairRow>>(
    rows: I,
) -> impl Iterator<Item = (Drum, Canon)> + use<'a, I> {
    rows.into_iter().filter_map(|row| match row.outcome {
        Outcome::Fallback(s) => Some((Drum::new(s.note(), s.stand_in()), row.source.entry.canon())),
        Outcome::Direct(_) | Outcome::Dropped { .. } => None,
    })
}

/// The approximated drums gathered by the target note that plays them, in note order.
fn merges_by_target<'a>(rows: impl IntoIterator<Item = &'a PairRow>) -> Vec<Merge> {
    let mut by_note: BTreeMap<Note, Merge> = BTreeMap::new();
    for (target, source) in approximated(rows) {
        by_note
            .entry(target.note)
            .or_insert_with(|| Merge {
                target,
                sources: BTreeSet::new(),
            })
            .sources
            .insert(source);
    }
    by_note.into_values().collect()
}

impl Changes {
    fn of<'a>(rows: impl IntoIterator<Item = &'a PairRow>, mapping: &Mapping) -> Self {
        let mut merges = merges_by_target(rows);
        merges.sort_by_key(|m| Reverse(m.sources.len()));
        Self {
            merges,
            dropped: mapping.dropped_drums().collect(),
        }
    }
}

pub struct PairPage {
    pub src: EngineLink,
    pub tgt: EngineLink,
    /// The source notes by the family of their drum, each family in note order.
    pub groups: Vec<FamilyGroup<PairRow>>,
    pub changes: Changes,
    pub tally: Tally,
    /// The pair's Ableton rack with the converter's defaults.
    pub rack: Download,
    /// The page for the other direction, when the site has one.
    pub reverse: Option<PairLink>,
    pub siblings: Vec<PairLink>,
}

impl PairPage {
    /// The link to this page, as the other pages show it.
    pub fn link(&self) -> PairLink {
        PairLink {
            slug: self.slug(),
            src_name: self.src.name.clone(),
            tgt_name: self.tgt.name.clone(),
        }
    }

    /// The pair's part of the page's address.
    pub fn slug(&self) -> String {
        pair_slug(&self.src.id, &self.tgt.id)
    }

    /// The pair as the page names it: source → target.
    pub fn title(&self) -> String {
        pair_title(&self.src.name, &self.tgt.name)
    }

    pub fn href(&self) -> SitePath {
        pair_href(&self.slug())
    }

    /// This page, as routing sees it.
    pub fn page(&self) -> Page {
        Page::Pair(self.href())
    }
}

/// A conversion with a pair page: the link to that page and its tally.
pub struct PairSummary {
    pub link: PairLink,
    pub tally: Tally,
}

pub(super) fn summary(pairs: &[PairPage], src: &str, tgt: &str) -> Result<PairSummary, BuildError> {
    let slug = pair_slug(src, tgt);
    pairs
        .iter()
        .find(|p| p.slug() == slug)
        .map(|p| PairSummary {
            link: p.link(),
            tally: p.tally,
        })
        .ok_or(BuildError::NoPairPage(slug))
}

pub(super) fn summaries(
    pairs: &[PairPage],
    wanted: &[(&str, &str)],
) -> Result<Vec<PairSummary>, BuildError> {
    wanted
        .iter()
        .map(|&(src, tgt)| summary(pairs, src, tgt))
        .collect()
}

/// The conversion as the converter makes it before any edit or setting change.
pub(super) fn default_mapping<'a>(src: &'a EngineMap, tgt: &'a EngineMap) -> Mapping<'a> {
    Mapping::new(src, tgt, &Overrides::default(), MissingDrums::default())
}

fn pair_rows(mapping: &Mapping) -> Vec<FamilyGroup<PairRow>> {
    by_family(mapping.played().map(|(note, outcome)| {
        let row = PairRow::new(note, outcome);
        (row.source().entry.family(), row)
    }))
}

/// A pair's page, and its rack file by address.
pub(super) fn pair_page(
    src: &EngineMap,
    tgt: &EngineMap,
    routes: &[Route],
) -> (PairPage, (SitePath, Vec<u8>)) {
    let mapping = default_mapping(src, tgt);
    let groups = pair_rows(&mapping);
    let rows = || groups.iter().flat_map(|g| &g.rows);
    let slug = pair_slug(src.id(), tgt.id());
    let RackFile {
        file_name,
        xml,
        packing,
        ..
    } = rack_file(&mapping, None);
    let href = rack_href(&slug);
    let rack = (href.clone(), packing.pack(xml));
    let page = PairPage {
        src: EngineLink::of(src),
        tgt: EngineLink::of(tgt),
        tally: Tally::of(rows()),
        changes: Changes::of(rows(), &mapping),
        rack: Download { href, file_name },
        groups,
        reverse: routes
            .iter()
            .any(|(s, t)| s.id() == tgt.id() && t.id() == src.id())
            .then(|| PairLink::of(tgt, src)),
        siblings: routes
            .iter()
            .filter(|(s, t)| s.id() == src.id() && t.id() != tgt.id())
            .map(|(s, t)| PairLink::of(s, t))
            .collect(),
    };
    (page, rack)
}
