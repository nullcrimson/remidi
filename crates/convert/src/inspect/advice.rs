use midiremap_kit::engine::{Catalog, EngineId, EngineMap};
use serde::Serialize;

use super::{
    fit::{ranked, Fit, Lacks},
    hits::NoteHits,
};
use crate::share::Share;

/// The fewest hits read that the advice names an engine for, and so that Convert asks about:
/// one-note probes and edge-case files miss all or nothing, and an engine guessed from a few
/// notes is one the visitor may never have heard of.
const NAMED_MIN_HITS: u32 = 16;

/// How many engines the advice lists as the closest.
const CLOSEST: usize = 3;

/// Convert asks about a source that misses at least one in this many of the hits read.
const ASK_MISSED_ONE_IN: u32 = 3;

/// What to tell a visitor about the chosen source.
#[derive(Serialize, Debug, Clone, PartialEq, Eq)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[cfg_attr(feature = "ts", derive(tsify::Tsify), tsify(missing_as_null))]
pub enum SourceAdvice {
    /// The source recognizes every hit.
    Fits,
    /// The source misses hits, and no engine is named: fewer than `NAMED_MIN_HITS` hits were
    /// read, or no other engine recognizes more of them.
    Unknown,
    /// The engine that recognizes the most hits is the target the advice was computed for:
    /// the file may already be in its layout.
    LooksLikeTarget(Named),
    /// Another engine recognizes more hits than the source, the best of them for the target
    /// as [`source_advice`] ranks them.
    Suggest {
        engine: EngineId,
        #[serde(flatten)]
        named: Named,
    },
}

/// What the advice says when it names an engine: `missing` of `hits` are hits the source does
/// not recognize; `recognized` are the hits the engine named recognizes; `ask` is what the
/// source lacks when Convert asks before converting.
#[derive(Serialize, Debug, Clone, PartialEq, Eq)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify), tsify(missing_as_null))]
pub struct Named {
    pub missing: u32,
    pub hits: u32,
    pub recognized: u32,
    pub ask: Option<Lacks>,
}

/// The advice for one source and target, with the ids it was computed for: a reader holding
/// another pair knows it is stale.
#[derive(Serialize, Debug, Clone, PartialEq, Eq)]
#[cfg_attr(
    feature = "ts",
    derive(tsify::Tsify),
    tsify(missing_as_null, hashmap_as_object)
)]
pub struct Advised {
    pub source: EngineId,
    pub target: Option<EngineId>,
    pub advice: SourceAdvice,
    /// The other engines that recognize the most hits, best first, whether or not they beat the
    /// source: none when fewer than `NAMED_MIN_HITS` hits were read.
    pub closest: Vec<EngineId>,
}

/// What to tell a visitor converting `hits` from `src` to `tgt`: [`SourceAdvice::Fits`] when
/// `src` recognizes every hit; otherwise, from `NAMED_MIN_HITS` hits read, the best engine of
/// `catalog` for `tgt` among those that recognize more hits than `src`, named as the target or
/// suggested; and [`SourceAdvice::Unknown`] when fewer hits were read or there is no such
/// engine. Engines rank by the most recognized hits, then the better standing, then the most
/// kick, snare and hi-hat hits, then the engines of `tgt`'s vendor, then `tgt` itself, then by
/// id.
pub fn source_advice(
    catalog: &Catalog,
    hits: &NoteHits,
    src: &EngineMap,
    tgt: Option<&EngineMap>,
) -> Advised {
    let played = hits.played();
    let read: u32 = played.iter().map(|&(_, count)| count).sum();
    let ranked = if read < NAMED_MIN_HITS {
        Vec::new()
    } else {
        ranked(catalog, &played, tgt)
    };
    let own = Fit::of(&played, src);
    let advice = match own.missed().filter(|missed| missed.part() > 0) {
        None => SourceAdvice::Fits,
        Some(missed) => missed_advice(&ranked, &own, missed, tgt),
    };
    let closest = ranked
        .iter()
        .map(Fit::engine)
        .filter(|engine| engine.id() != src.id())
        .take(CLOSEST)
        .map(EngineId::from)
        .collect();
    Advised {
        source: EngineId::from(src),
        target: tgt.map(EngineId::from),
        advice,
        closest,
    }
}

/// The advice for a source that fits as `own` and misses the `missed` share of the hits, from the
/// `ranked` engines: none when fewer than `NAMED_MIN_HITS` hits were read.
fn missed_advice(
    ranked: &[Fit],
    own: &Fit,
    missed: Share,
    tgt: Option<&EngineMap>,
) -> SourceAdvice {
    let Some(best) = ranked
        .first()
        .filter(|best| best.recognized() > own.recognized())
    else {
        return SourceAdvice::Unknown;
    };
    let named = Named {
        missing: missed.part(),
        hits: missed.whole(),
        recognized: best.recognized(),
        ask: asks(own, best, missed),
    };
    if tgt.is_some_and(|tgt| tgt.id() == best.engine().id()) {
        SourceAdvice::LooksLikeTarget(named)
    } else {
        SourceAdvice::Suggest {
            engine: best.engine().into(),
            named,
        }
    }
}

/// What `own` lacks when Convert asks first: the source misses a third or more of the hits and
/// reads no kick or no snare, and the `candidate` reads both.
fn asks(own: &Fit, candidate: &Fit, missed: Share) -> Option<Lacks> {
    let asked = missed.reaches_one_in(ASK_MISSED_ONE_IN) && candidate.lacks().is_none();
    asked.then(|| own.lacks()).flatten()
}

#[cfg(test)]
mod tests {
    use midiremap_testkit::{engine_json, played};

    use super::*;
    use crate::{inspect::note_hits, parts::ChannelScope};

    const KICK: &str = "kick.main";
    const SNARE: &str = "snare1.hit";
    const HAT: &str = "hat.closed";

    fn engine(id: &str, notes: &[(u8, &str)]) -> EngineMap {
        EngineMap::from_json(&engine_json(id, notes).to_string()).unwrap()
    }

    fn hits_of(keys: &[(u8, usize)]) -> NoteHits {
        note_hits(&played(keys), &ChannelScope::Auto.into()).unwrap()
    }

    fn advise(engines: Vec<EngineMap>, hits: &NoteHits, src: &str, tgt: Option<&str>) -> Advised {
        let catalog = Catalog::from_maps(engines).unwrap();
        let source = catalog.get(src).unwrap();
        source_advice(&catalog, hits, source, tgt.and_then(|t| catalog.get(t)))
    }

    fn kit(id: &str) -> EngineMap {
        engine(id, &[(36, KICK), (38, SNARE), (42, HAT)])
    }

    fn groove() -> NoteHits {
        hits_of(&[(36, 6), (38, 5), (42, 5)])
    }

    /// What Convert asks about when the source `own` is read beside a full kit, over `kicks`
    /// kick, `snares` snare and `hats` hi-hat hits.
    fn asked(own: &[(u8, &str)], kicks: usize, snares: usize, hats: usize) -> Option<Lacks> {
        asked_beside(own, kit("b"), kicks, snares, hats)
    }

    fn asked_beside(
        own: &[(u8, &str)],
        candidate: EngineMap,
        kicks: usize,
        snares: usize,
        hats: usize,
    ) -> Option<Lacks> {
        let hits = hits_of(&[(36, kicks), (38, snares), (42, hats)]);
        let advised = advise(vec![engine("a", own), candidate], &hits, "a", None);
        match &advised.advice {
            SourceAdvice::LooksLikeTarget(named) | SourceAdvice::Suggest { named, .. } => named.ask,
            SourceAdvice::Fits | SourceAdvice::Unknown => {
                panic!("a source missing hits beside a full kit is told of an engine")
            }
        }
    }

    #[test]
    fn a_source_that_recognizes_every_hit_fits() {
        let advised = advise(vec![kit("a"), kit("b")], &groove(), "a", Some("b"));
        assert_eq!(advised.advice, SourceAdvice::Fits);
    }

    #[test]
    fn a_source_fits_a_file_without_hits() {
        let advised = advise(vec![kit("a")], &NoteHits::default(), "a", None);
        assert_eq!(advised.advice, SourceAdvice::Fits);
    }

    #[test]
    fn a_source_no_engine_reads_better_is_unknown() {
        let partial = engine("a", &[(36, KICK)]);
        let advised = advise(
            vec![partial, engine("b", &[(38, SNARE)])],
            &groove(),
            "a",
            None,
        );
        assert_eq!(advised.advice, SourceAdvice::Unknown);
    }

    #[test]
    fn the_best_other_engine_is_suggested() {
        let partial = engine("a", &[(36, KICK)]);
        let advised = advise(
            vec![partial, kit("b"), engine("c", &[(36, KICK), (38, SNARE)])],
            &groove(),
            "a",
            None,
        );
        assert_eq!(
            advised.advice,
            SourceAdvice::Suggest {
                engine: EngineId::from(&kit("b")),
                named: Named {
                    missing: 10,
                    hits: 16,
                    recognized: 16,
                    ask: Some(Lacks::Snare),
                },
            }
        );
    }

    #[test]
    fn the_target_is_named_when_it_ranks_first() {
        let partial = engine("a", &[(36, KICK)]);
        let advised = advise(vec![partial, kit("b"), kit("t")], &groove(), "a", Some("t"));
        assert_eq!(
            advised.advice,
            SourceAdvice::LooksLikeTarget(Named {
                missing: 10,
                hits: 16,
                recognized: 16,
                ask: Some(Lacks::Snare),
            })
        );
    }

    fn few() -> NoteHits {
        hits_of(&[(36, 5), (38, 5), (42, 5)])
    }

    #[test]
    fn suggests_no_engine_below_sixteen_hits() {
        let partial = engine("a", &[(36, KICK)]);
        let advised = advise(vec![partial, kit("b")], &few(), "a", None);
        assert_eq!(advised.advice, SourceAdvice::Unknown);
    }

    #[test]
    fn names_no_target_below_sixteen_hits() {
        let partial = engine("a", &[(36, KICK)]);
        let advised = advise(vec![partial, kit("t")], &few(), "a", Some("t"));
        assert_eq!(advised.advice, SourceAdvice::Unknown);
    }

    #[test]
    fn the_advice_names_the_source_and_target_it_was_computed_for() {
        let advised = advise(vec![kit("a"), kit("b")], &groove(), "a", Some("b"));
        assert_eq!(
            advised,
            Advised {
                source: EngineId::from(&kit("a")),
                target: Some(EngineId::from(&kit("b"))),
                advice: SourceAdvice::Fits,
                closest: vec![EngineId::from(&kit("b"))],
            }
        );
    }

    fn closest_to(engines: Vec<EngineMap>, hits: &NoteHits, tgt: Option<&str>) -> Vec<EngineId> {
        advise(engines, hits, "a", tgt).closest
    }

    fn ids(ids: &[&str]) -> Vec<EngineId> {
        ids.iter().map(|id| EngineId::from(&kit(id))).collect()
    }

    fn kick_and_snare(id: &str) -> EngineMap {
        engine(id, &[(36, KICK), (38, SNARE)])
    }

    #[test]
    fn the_closest_engines_are_the_three_that_read_most_best_first() {
        let engines = vec![
            engine("a", &[(36, KICK)]),
            engine("b", &[(36, KICK)]),
            kick_and_snare("c"),
            kit("d"),
            kick_and_snare("e"),
        ];
        assert_eq!(closest_to(engines, &groove(), None), ids(&["d", "c", "e"]));
    }

    #[test]
    fn the_closest_engines_need_not_beat_the_source_and_include_the_target() {
        let engines = vec![kit("a"), kick_and_snare("b"), kick_and_snare("t")];
        assert_eq!(closest_to(engines, &groove(), Some("t")), ids(&["t", "b"]));
    }

    #[test]
    fn an_engine_that_reads_nothing_is_not_close() {
        let engines = vec![kit("a"), engine("b", &[(90, KICK)])];
        assert_eq!(closest_to(engines, &groove(), None), ids(&[]));
    }

    #[test]
    fn no_engine_is_close_below_sixteen_hits() {
        assert_eq!(closest_to(vec![kit("a"), kit("b")], &few(), None), ids(&[]));
    }

    #[test]
    fn asks_from_sixteen_hits() {
        assert_eq!(asked(&[(38, SNARE), (42, HAT)], 6, 5, 5), Some(Lacks::Kick));
    }

    const KICK_AND_HAT: [(u8, &str); 2] = [(36, KICK), (42, HAT)];

    #[test]
    fn asks_when_a_third_is_missed() {
        assert_eq!(asked(&KICK_AND_HAT, 16, 16, 16), Some(Lacks::Snare));
    }

    #[test]
    fn does_not_ask_when_less_than_a_third_is_missed() {
        assert_eq!(asked(&KICK_AND_HAT, 17, 15, 16), None);
    }

    #[test]
    fn does_not_ask_a_source_that_reads_a_kick_and_a_snare() {
        assert_eq!(asked(&[(36, KICK), (38, SNARE)], 8, 8, 32), None);
    }

    #[test]
    fn does_not_ask_when_the_candidate_reads_no_snare() {
        let kick_and_hat = engine("b", &KICK_AND_HAT);
        assert_eq!(asked_beside(&[(42, HAT)], kick_and_hat, 16, 16, 16), None);
    }

    #[test]
    fn does_not_ask_when_the_candidate_reads_no_kick() {
        let snare_and_hat = engine("b", &[(38, SNARE), (42, HAT)]);
        assert_eq!(asked_beside(&[(42, HAT)], snare_and_hat, 16, 16, 16), None);
    }

    #[test]
    fn says_what_the_source_lacks() {
        assert_eq!(asked(&[(42, HAT)], 16, 16, 16), Some(Lacks::KickAndSnare));
    }

    #[test]
    fn the_target_case_asks_too() {
        let hats = engine("a", &[(42, HAT)]);
        let advised = advise(
            vec![hats, kit("t")],
            &hits_of(&[(36, 8), (38, 8), (42, 8)]),
            "a",
            Some("t"),
        );
        assert_eq!(
            advised.advice,
            SourceAdvice::LooksLikeTarget(Named {
                missing: 16,
                hits: 24,
                recognized: 24,
                ask: Some(Lacks::KickAndSnare),
            })
        );
    }
}
