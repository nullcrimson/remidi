use std::collections::HashSet;

use midiremap_kit::{
    canon::{
        rules::{rules, DrumKind},
        Canon, CymArtic, CymSlot,
    },
    engine::{Catalog, EngineMap},
};
use midiremap_note::Note;
use rayon::prelude::*;

use super::{all_pairs, assert_none, lands_by_match};
use crate::{resolve_on, Mapping, MissingDrums, Outcome};

fn first_agreed(tgt: &EngineMap, canon: Canon) -> Option<Note> {
    rules(canon)
        .own_strokes
        .into_iter()
        .find_map(|s| tgt.encode(s))
}

/// A pair of engines, its mappings under both settings, the drums the source plays that the
/// target lacks, and the toms among them the spread moves under `Nearest`, which `toms.rs`
/// judges there. An open main hi-hat that lands on another opening of the target's is a
/// matched opening under both settings, which the hat ladder's proofs in the kit judge, and is left out.
struct Pair<'a> {
    tgt: &'a EngineMap,
    near: Mapping<'a>,
    drop: Mapping<'a>,
    label: String,
    missing: Vec<Canon>,
    matched: HashSet<Canon>,
}

impl<'a> Pair<'a> {
    fn new(src: &'a EngineMap, tgt: &'a EngineMap) -> Self {
        let near = Mapping::new(src, tgt, &Default::default(), MissingDrums::Nearest);
        let drop = Mapping::new(src, tgt, &Default::default(), MissingDrums::Drop);
        let missing: Vec<Canon> = Canon::all()
            .iter()
            .copied()
            .filter(|&c| src.encode(c).is_some() && tgt.encode(c).is_none())
            .filter(|&c| !(c.rung().is_some() && lands_by_match(&near, tgt, c)))
            .collect();
        let matched = missing
            .iter()
            .copied()
            .filter(|&c| lands_by_match(&near, tgt, c))
            .collect();
        let label = format!("{} -> {}", src.id(), tgt.id());
        Self {
            tgt,
            near,
            drop,
            label,
            missing,
            matched,
        }
    }

    fn failures(&self) -> impl Iterator<Item = String> + '_ {
        self.missing.iter().flat_map(move |&canon| {
            let want = first_agreed(self.tgt, canon);
            let dropped = self.drop.resolve_canon(canon).note();
            let nearest = self.near.resolve_canon(canon);
            let pair = format!("{}: {canon}", self.label);
            let drop_failure = (dropped != want)
                .then(|| format!("{pair} (drop) played {dropped:?}, agreed {want:?}"));
            let nearest_failure = match (want, nearest.played(), canon.cymbal()) {
                (None, played, Some((slot @ (CymSlot::Crash(_) | CymSlot::China(_)), a)))
                    if a.is_bell()
                        && resolve_on(self.tgt, canon, MissingDrums::Nearest)
                            .note()
                            .is_none() =>
                {
                    let hit = self
                        .near
                        .resolve_canon(Canon::of_cymbal(slot, CymArtic::Hit))
                        .played();
                    (played != hit)
                        .then(|| format!("{pair} (nearest) bell played {played:?}, hit {hit:?}"))
                }
                _ if self.matched.contains(&canon) => None,
                (Some(_), played, _) if played.map(|(_, n)| n) != want => Some(format!(
                    "{pair} (nearest) played {played:?}, agreed {want:?}"
                )),
                (None, Some((landed, _)), _) => {
                    let allowed = rules(canon).lands_on.contains(&DrumKind::from(landed));
                    (canon.same_drum(landed) || !allowed)
                        .then(|| format!("{pair} (nearest) crossed to {landed}"))
                }
                _ => None,
            };
            drop_failure.into_iter().chain(nearest_failure)
        })
    }
}

#[test]
fn every_builtin_pair_plays_the_agreed_stand_in_or_drops() {
    let pairs: Vec<Pair> = all_pairs()
        .par_iter()
        .map(|&(src, tgt)| Pair::new(src, tgt))
        .collect();
    let checked: usize = pairs.iter().map(|p| p.missing.len()).sum();
    let failures: Vec<String> = pairs.par_iter().flat_map_iter(Pair::failures).collect();
    assert!(checked > 10_000, "checked only {checked}");
    assert_none(
        &failures,
        &format!("of {checked} break the agreed fallbacks"),
    );
}

#[test]
fn every_engine_on_itself_plays_each_note_on_its_own_drum() {
    let moved: Vec<String> = Catalog::shared()
        .engines()
        .flat_map(|engine| {
            let mapping = Mapping::new(engine, engine, &Default::default(), MissingDrums::Nearest);
            engine
                .source_notes()
                .iter()
                .filter(|drum| !matches!(mapping.get(drum.note), Some(Outcome::Direct(_))))
                .map(|drum| format!("{} {}", engine.id(), drum.note.get()))
                .collect::<Vec<_>>()
        })
        .collect();
    assert_none(&moved, "notes leave their own drum");
}
