use midiremap_kit::canon::Family;
use midiremap_mapping::Outcome;

use super::rows::PairRow;

/// How many notes of one kind land exactly, approximately, or nowhere.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Counts {
    pub exact: usize,
    pub approximated: usize,
    pub dropped: usize,
}

impl Counts {
    fn count(&mut self, outcome: Outcome) {
        match outcome {
            Outcome::Direct(_) => self.exact += 1,
            Outcome::Fallback(_) => self.approximated += 1,
            Outcome::Dropped { .. } => self.dropped += 1,
        }
    }

    fn total(&self) -> usize {
        self.exact + self.approximated + self.dropped
    }

    fn played(&self) -> usize {
        self.exact + self.approximated
    }
}

/// A pair's notes counted apart for the kit and for percussion, which many engines lack.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Tally {
    pub kit: Counts,
    pub percussion: Counts,
}

impl Tally {
    pub(super) fn of<'a>(rows: impl IntoIterator<Item = &'a PairRow>) -> Self {
        rows.into_iter().fold(Self::default(), |mut tally, row| {
            let counts = match row.outcome.canon().family() {
                Family::Percussion => &mut tally.percussion,
                Family::Kick
                | Family::Snare
                | Family::Toms
                | Family::HiHat
                | Family::Cymbals
                | Family::Aux => &mut tally.kit,
            };
            counts.count(row.outcome);
            tally
        })
    }

    /// Notes that land on their exact equivalent.
    pub fn exact(&self) -> usize {
        self.kit.exact + self.percussion.exact
    }

    /// Notes another drum plays.
    pub fn approximated(&self) -> usize {
        self.kit.approximated + self.percussion.approximated
    }

    /// Notes nothing plays.
    pub fn dropped(&self) -> usize {
        self.kit.dropped + self.percussion.dropped
    }

    /// All the pair's notes.
    pub fn total(&self) -> usize {
        self.kit.total() + self.percussion.total()
    }

    /// Notes that do not land on their exact equivalent.
    pub fn changes(&self) -> usize {
        self.approximated() + self.dropped()
    }

    /// The share of the kit notes that play, exactly or on another drum, in whole percent;
    /// 100 when there are none, since none is lost.
    pub fn kit_played_percent(&self) -> usize {
        rounded_percent(self.kit.played(), self.kit.total()).unwrap_or(100)
    }
}

/// `part` of `whole` in whole percent, a half rounded up; `None` when `whole` is 0.
fn rounded_percent(part: usize, whole: usize) -> Option<usize> {
    const PERCENT: usize = 100;
    (2 * part * PERCENT + whole).checked_div(2 * whole)
}
