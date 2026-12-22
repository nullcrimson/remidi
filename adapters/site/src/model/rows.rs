use std::collections::BTreeMap;

use midiremap_kit::{canon::Family, engine::Drum};
use midiremap_mapping::Outcome;
use midiremap_note::{Note, OctaveBase};

/// Rows of one drum family, a table of its own on the page.
pub struct FamilyGroup<R> {
    pub family: Family,
    pub rows: Vec<R>,
}

impl<R> FamilyGroup<R> {
    /// The id of the group's table, which the page's jump links name.
    pub fn anchor(&self) -> String {
        format!("g-{}", self.family.label().to_lowercase())
    }
}

/// Rows grouped by family, in family order, with no empty group; rows keep their order.
pub(super) fn by_family<R>(rows: impl IntoIterator<Item = (Family, R)>) -> Vec<FamilyGroup<R>> {
    let mut groups: BTreeMap<Family, Vec<R>> = BTreeMap::new();
    for (family, row) in rows {
        groups.entry(family).or_default().push(row);
    }
    groups
        .into_iter()
        .map(|(family, rows)| FamilyGroup { family, rows })
        .collect()
}

/// Whether a note is the one the engine plays its drum on, or another note for the same drum.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum NoteRole {
    Main,
    Extra,
}

/// A row of an engine page's note table.
pub struct EngineRow {
    pub cell: Drum,
    pub role: NoteRole,
}

impl EngineRow {
    /// Lower-case text the engine page filter matches against.
    pub fn search(&self) -> String {
        let Drum { note, entry } = &self.cell;
        let [c1, c2] = [OctaveBase::C1, OctaveBase::C2].map(|base| note.name(base));
        format!("{note} {c1} {c2} {}", entry.label()).to_lowercase()
    }
}

pub struct PairRow {
    pub(super) source: Drum,
    pub(super) outcome: Outcome,
}

impl PairRow {
    /// The row of the source note `note`, whose drum `outcome` is about.
    pub fn new(note: Note, outcome: Outcome) -> Self {
        Self {
            source: Drum::new(note, outcome.canon()),
            outcome,
        }
    }

    pub fn source(&self) -> &Drum {
        &self.source
    }

    pub fn outcome(&self) -> Outcome {
        self.outcome
    }

    /// The word the page marks the outcome with.
    pub fn outcome_word(&self) -> &'static str {
        match self.outcome {
            Outcome::Direct(_) => "exact",
            Outcome::Fallback(_) => "approximated",
            Outcome::Dropped { .. } => "dropped",
        }
    }

    /// The target drum the note lands on; `None` when it is dropped.
    pub fn target(&self) -> Option<Drum> {
        self.outcome
            .played()
            .map(|(canon, note)| Drum::new(note, canon))
    }
}

impl FamilyGroup<PairRow> {
    /// Whether every note of the group lands on its exact equivalent.
    pub fn all_exact(&self) -> bool {
        self.rows
            .iter()
            .all(|r| matches!(r.outcome, Outcome::Direct(_)))
    }
}
