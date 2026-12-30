use std::{collections::BTreeMap, iter::Sum};

use midiremap_kit::canon::Canon;
use midiremap_mapping::{Kept, Outcome};
use midiremap_note::Note;
use serde::{Deserialize, Serialize};

use crate::share::Share;

/// How a drum the target lacks was played: on which stand-in drum, on which note, how often.
#[derive(Serialize, Debug, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(
    feature = "ts",
    derive(tsify::Tsify),
    tsify(missing_as_null, hashmap_as_object)
)]
pub struct FallbackTally {
    pub stand_in: Canon,
    pub note: Note,
    pub count: u32,
}

/// What became of the hits on a note the source does not recognize: removed, or kept on its
/// number, where the target plays no drum or the drum it names.
#[derive(Serialize, Debug, PartialEq, Eq, Clone, Copy)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub enum UnmappedFate {
    Removed,
    KeptFree,
    KeptOnto(Canon),
}

impl UnmappedFate {
    /// The fate of the hits on a note the source does not recognize, which the mapping keeps
    /// as `kept`, or removes when that is `None`.
    pub(crate) fn of(kept: Option<Kept>) -> Self {
        match kept {
            None => Self::Removed,
            Some(Kept { plays: None, .. }) => Self::KeptFree,
            Some(Kept {
                plays: Some(canon), ..
            }) => Self::KeptOnto(canon),
        }
    }
}

/// The hits on a note the source does not recognize, and what became of them.
#[derive(Serialize, Debug, PartialEq, Eq, Clone, Copy)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Unmapped {
    pub hits: u32,
    pub fate: UnmappedFate,
}

/// What a conversion did with each note hit; only the converter tallies it.
#[derive(Default, Serialize, Debug, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(
    feature = "ts",
    derive(tsify::Tsify),
    tsify(missing_as_null, hashmap_as_object)
)]
pub struct Report {
    /// Hits on source notes the source engine does not map, with what became of them.
    #[serde(serialize_with = "Note::text_keys")]
    #[cfg_attr(feature = "ts", tsify(type = "Record<Note, Unmapped>"))]
    pub unmapped_source: BTreeMap<Note, Unmapped>,
    /// Hits played on a stand-in because the target lacks the drum.
    pub fallback_used: BTreeMap<Canon, FallbackTally>,
    /// Hits left out because nothing on the target may play them.
    pub dropped: BTreeMap<Canon, u32>,
    /// Note hits left as they were because the channel scope did not select them.
    pub untouched: u32,
    /// Note hits the output plays, directly or on a substitute: each written on its own
    /// note-on, or merged into another hit's note-on of the same tick on its key.
    pub converted: u32,
    /// Hits not written because they sound inside another hit's note-on of the same tick on
    /// their key, converted or kept alike: the output holds `converted + kept unrecognized +
    /// untouched - merged` note-ons.
    pub merged: u32,
    /// The hits the channel scope selected, and those of them the output does not play.
    #[serde(flatten)]
    pub loss: Loss,
}

/// A loss is heavy when at least one in this many of the hits read is left out of the file.
const HEAVY_LOSS_ONE_IN: u32 = 4;

/// The note hits the channel scope selected in one or more conversions, and those of them the
/// output does not play: dropped, or unmapped and removed. A kept unrecognized hit is not lost.
#[derive(Serialize, Deserialize, Default, Debug, Clone, Copy, PartialEq, Eq)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Loss {
    pub read: u32,
    pub lost: u32,
}

impl Loss {
    /// Whether the loss is heavy: a quarter of the hits read or more. Nothing read loses
    /// nothing.
    pub fn is_heavy(self) -> bool {
        Share::of(self.lost, self.read).is_some_and(|share| share.reaches_one_in(HEAVY_LOSS_ONE_IN))
    }
}

impl Sum for Loss {
    fn sum<I: Iterator<Item = Self>>(losses: I) -> Self {
        losses.fold(Self::default(), |a, b| Self {
            read: a.read.saturating_add(b.read),
            lost: a.lost.saturating_add(b.lost),
        })
    }
}

/// A conversion's [`Report`] while it is tallied: the hits on each note the source does not
/// recognize are counted, and each such note is given its fate once, when the tally closes.
#[derive(Default)]
pub(crate) struct Tally {
    report: Report,
    unmapped: BTreeMap<Note, u32>,
}

impl Tally {
    pub(crate) fn record_untouched(&mut self) {
        self.report.untouched += 1;
    }

    pub(crate) fn record_merged(&mut self, hits: u32) {
        self.report.merged += hits;
    }

    /// Tallies one hit on `note`, which the source does not recognize.
    pub(crate) fn record_unmapped(&mut self, note: Note) {
        *self.unmapped.entry(note).or_default() += 1;
    }

    /// Tallies one hit on a source note the source recognizes, by where its drum lands.
    pub(crate) fn record(&mut self, outcome: Outcome) {
        let report = &mut self.report;
        match outcome {
            fallback @ Outcome::Fallback(s) => {
                let (canon, stand_in, note) = (fallback.canon(), s.stand_in(), s.note());
                report.converted += 1;
                report
                    .fallback_used
                    .entry(canon)
                    .or_insert(FallbackTally {
                        stand_in,
                        note,
                        count: 0,
                    })
                    .count += 1
            }
            Outcome::Dropped { canon, .. } => *report.dropped.entry(canon).or_default() += 1,
            Outcome::Direct(_) => report.converted += 1,
        }
    }

    /// The report, each unrecognized note with its hits given its `fate`: the hits read are
    /// the converted, the dropped and the unrecognized; the hits lost are the dropped and the
    /// removed.
    pub(crate) fn closed(self, fate: impl Fn(Note) -> UnmappedFate) -> Report {
        let unmapped_source: BTreeMap<Note, Unmapped> = self
            .unmapped
            .into_iter()
            .map(|(note, hits)| {
                let fate = fate(note);
                (note, Unmapped { hits, fate })
            })
            .collect();
        let dropped = self.report.dropped.values().sum::<u32>();
        let (removed, kept): (Vec<Unmapped>, Vec<Unmapped>) = unmapped_source
            .values()
            .copied()
            .partition(|unmapped| unmapped.fate == UnmappedFate::Removed);
        let hits = |unmapped: Vec<Unmapped>| unmapped.iter().map(|u| u.hits).sum::<u32>();
        let lost = dropped + hits(removed);
        Report {
            unmapped_source,
            loss: Loss {
                read: self.report.converted + lost + hits(kept),
                lost,
            },
            ..self.report
        }
    }
}

#[cfg(test)]
mod tests {
    use midiremap_kit::canon::k;
    use midiremap_mapping::{Landing, StandIn};
    use midiremap_note::n;

    use super::*;

    fn open3() -> Canon {
        k("hat.open3")
    }

    fn snare() -> Canon {
        k("snare1.hit")
    }

    fn removed(_: Note) -> UnmappedFate {
        UnmappedFate::Removed
    }

    fn tally() -> Tally {
        let (open3, snare) = (open3(), snare());
        let mut r = Tally::default();
        r.record_unmapped(n(99));
        r.record(Outcome::Fallback(StandIn::new(
            open3,
            open3,
            k("hat.closed"),
            n(60),
        )));
        r.record(Outcome::Dropped {
            canon: snare,
            other_drum: false,
        });
        r.record(Outcome::Direct(Landing::itself(k("kick.main"), n(50))));
        r
    }

    fn tallied_report() -> Report {
        tally().closed(removed)
    }

    #[test]
    fn report_tallies_an_unmapped_note() {
        let r = tallied_report();
        assert_eq!(
            r.unmapped_source,
            BTreeMap::from([(
                n(99),
                Unmapped {
                    hits: 1,
                    fate: UnmappedFate::Removed
                }
            )])
        );
    }

    #[test]
    fn report_tallies_a_fallback() {
        let r = tallied_report();
        assert_eq!(
            r.fallback_used,
            BTreeMap::from([(
                open3(),
                FallbackTally {
                    stand_in: k("hat.closed"),
                    note: n(60),
                    count: 1
                }
            )])
        );
    }

    #[test]
    fn a_fallback_tally_serializes_its_stand_in_in_camel_case() {
        let r = tallied_report();
        let json = serde_json::to_value(&r).unwrap();
        assert_eq!(
            json["fallbackUsed"]["hat.open3"],
            serde_json::json!({ "standIn": "hat.closed", "note": 60, "count": 1 })
        );
    }

    #[test]
    fn report_tallies_a_dropped_drum() {
        let r = tallied_report();
        assert_eq!(r.dropped, BTreeMap::from([(snare(), 1)]));
    }

    #[test]
    fn report_counts_direct_and_fallback_hits_as_converted() {
        let r = tallied_report();
        assert_eq!(r.converted, 2);
    }

    #[test]
    fn recorded_hits_are_not_untouched() {
        let r = tallied_report();
        assert_eq!(r.untouched, 0);
    }

    #[test]
    fn report_counts_an_untouched_event() {
        let mut r = tally();
        r.record_untouched();
        assert_eq!(r.closed(removed).untouched, 1);
    }

    #[test]
    fn read_is_every_hit_but_the_untouched() {
        let mut r = tally();
        r.record_untouched();
        let r = r.closed(removed);
        assert_eq!((r.loss.read, r.untouched), (4, 1));
    }

    #[test]
    fn lost_is_the_dropped_and_the_removed() {
        assert_eq!(tallied_report().loss.lost, 2);
    }

    fn loss(lost: u32, read: u32) -> Loss {
        Loss { read, lost }
    }

    #[test]
    fn a_loss_of_a_quarter_of_the_hits_read_is_heavy() {
        assert!(loss(12, 48).is_heavy());
    }

    #[test]
    fn a_loss_of_less_than_a_quarter_is_not_heavy() {
        assert!(!loss(11, 48).is_heavy());
    }

    #[test]
    fn nothing_read_is_no_heavy_loss() {
        assert!(!loss(0, 0).is_heavy());
    }

    #[test]
    fn a_loss_is_handed_in_as_its_counts() {
        assert_eq!(
            serde_json::from_str::<Loss>(r#"{"read":4,"lost":1}"#).unwrap(),
            loss(1, 4)
        );
    }

    #[test]
    fn losses_sum_the_hits_they_read_and_lost() {
        let sum: Loss = [loss(1, 4), loss(0, 0), loss(2, 3)].into_iter().sum();
        assert_eq!(sum, loss(3, 7));
    }

    #[test]
    fn a_kept_note_is_read_and_not_lost() {
        let mut r = Tally::default();
        r.record_unmapped(n(99));
        let r = r.closed(|_| UnmappedFate::KeptFree);
        assert_eq!(r.loss, loss(0, 1));
    }

    #[test]
    fn report_serializes_sorted_with_string_note_keys() {
        let mut r = Tally::default();
        for note in [99, 5, 12, 5] {
            r.record_unmapped(n(note));
        }
        for key in ["splash.1.hit", "china.1.hit"] {
            r.record(Outcome::Dropped {
                canon: key.parse().unwrap(),
                other_drum: false,
            });
        }
        let r = r.closed(|note| match note.get() {
            5 => UnmappedFate::KeptOnto(k("kick.main")),
            12 => UnmappedFate::KeptFree,
            _ => UnmappedFate::Removed,
        });
        assert_eq!(
            serde_json::to_string(&r).unwrap(),
            r#"{"unmappedSource":{"5":{"hits":2,"fate":{"keptOnto":"kick.main"}},"12":{"hits":1,"fate":"keptFree"},"99":{"hits":1,"fate":"removed"}},"fallbackUsed":{},"dropped":{"china.1.hit":1,"splash.1.hit":1},"untouched":0,"converted":0,"merged":0,"read":6,"lost":3}"#
        );
    }
}
