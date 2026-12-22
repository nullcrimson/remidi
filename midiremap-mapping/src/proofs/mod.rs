mod audit;
mod cymbals;
mod landings;
mod open_hats;
mod pairs;
mod toms;

use expect_test::expect_file;
use midiremap_kit::{
    canon::{
        rules::{rules, snapshot, stand_in_rank, Anchor, DrumKind},
        Canon,
    },
    engine::{Catalog, EngineMap},
};

use crate::{resolve_on, Mapping, MissingDrums};

/// Every ordered pair of built-in engines, an engine with itself included.
fn all_pairs() -> Vec<(&'static EngineMap, &'static EngineMap)> {
    let engines: Vec<&EngineMap> = Catalog::shared().engines().collect();
    engines
        .iter()
        .flat_map(|&src| engines.iter().map(move |&tgt| (src, tgt)))
        .collect()
}

/// How many failures a proof names when it fails.
const SHOWN: usize = 25;

/// Fails, naming how many `failures` there are, `what` they break and the first few, unless
/// there are none.
fn assert_none(failures: &[String], what: &str) {
    assert!(
        failures.is_empty(),
        "{} {what}, e.g.\n{}",
        failures.len(),
        failures[..failures.len().min(SHOWN)].join("\n")
    );
}

/// Whether `c` lands by match on another note than its chain would give it, which the proofs
/// of that match judge (`main_open_hat.rs` for an open main hi-hat), not the stand-in table.
fn lands_by_match(near: &Mapping, tgt: &EngineMap, c: Canon) -> bool {
    near.matched_drum(c).is_some()
        && near.resolve_canon(c).note() != resolve_on(tgt, c, MissingDrums::Nearest).note()
}

#[test]
fn the_rule_table_matches_its_reviewed_snapshot() {
    expect_file!["../../tests/golden/rules.txt"].assert_eq(&snapshot());
}

#[test]
fn every_chain_lists_the_agreed_strokes_of_its_own_drum_first() {
    for &c in Canon::all() {
        let chain = c.fallback_chain();
        let own: Vec<Canon> = chain
            .iter()
            .copied()
            .take_while(|&o| c.same_drum(o))
            .collect();
        assert_eq!(own, rules(c).own_strokes, "{c}");
        assert!(
            chain[own.len()..].iter().all(|&o| !c.same_drum(o)),
            "{c} comes back to its own drum: {chain:?}"
        );
    }
}

#[test]
fn every_chain_reaches_other_drums_only_of_the_kinds_its_rules_allow_one_kind_after_another() {
    for &c in Canon::all() {
        let allowed = rules(c).lands_on;
        let others: Vec<Canon> = c
            .fallback_chain()
            .iter()
            .copied()
            .filter(|&o| !c.same_drum(o))
            .collect();
        for &o in &others {
            let kind = DrumKind::from(o);
            assert!(allowed.contains(&kind), "{c} stands in with {o} ({kind})");
        }
        let mut runs: Vec<DrumKind> = others.into_iter().map(DrumKind::from).collect();
        runs.dedup();
        let rank = |k: &DrumKind| allowed.iter().position(|a| a == k);
        assert!(
            runs.windows(2).all(|w| rank(&w[0]) < rank(&w[1])),
            "{c} reaches {runs:?}, rules prefer {allowed:?} with each kind in one run"
        );
    }
}

#[test]
fn every_crash_on_a_rides_chain_is_a_stroke_its_rules_let_it_stand_in_on() {
    for &c in Canon::all() {
        if DrumKind::from(c) != DrumKind::Ride {
            continue;
        }
        for &o in c.fallback_chain() {
            assert!(
                DrumKind::from(o) != DrumKind::Crash || stand_in_rank(c, o).is_some(),
                "{c} falls to {o}, which its rules do not rank"
            );
        }
    }
}

#[test]
fn every_drum_plays_on_any_kit_with_one_of_its_anchors() {
    for &c in Canon::all() {
        if let Anchor::Any(anchors) = rules(c).anchor {
            let chain = c.fallback_chain();
            for a in anchors {
                assert!(
                    a == c || chain.contains(&a),
                    "{c} never reaches its anchor {a}"
                );
            }
        }
    }
}
