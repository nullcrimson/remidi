//! Shares of a count. A ratio of `num-rational` is reduced and forgets its whole; a share adds up
//! parts and wholes.

use std::{num::NonZeroU32, ops::Add};

/// A part of a non-empty whole, such as the hits a source misses of those read.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) struct Share {
    part: u32,
    whole: NonZeroU32,
}

impl Share {
    /// `part` of `whole`; `None` when the whole is empty or `part` exceeds it.
    pub(crate) fn of(part: u32, whole: u32) -> Option<Self> {
        NonZeroU32::new(whole)
            .filter(|whole| part <= whole.get())
            .map(|whole| Self { part, whole })
    }

    /// `part` of the whole that `part` and `rest` make; `None` when both are zero.
    pub(crate) fn split(part: u32, rest: u32) -> Option<Self> {
        NonZeroU32::new(part + rest).map(|whole| Self { part, whole })
    }

    /// The part of the whole the share is.
    pub(crate) fn part(self) -> u32 {
        self.part
    }

    /// The whole the share is a part of, never empty.
    pub(crate) fn whole(self) -> u32 {
        self.whole.get()
    }

    /// Whether the share is at least one in `n`, compared without division.
    pub(crate) fn reaches_one_in(self, n: u32) -> bool {
        u64::from(self.part) * u64::from(n) >= u64::from(self.whole.get())
    }
}

impl Add for Share {
    type Output = Self;

    /// The parts of both shares, of both wholes.
    fn add(self, other: Self) -> Self {
        Self {
            part: self.part + other.part,
            whole: self.whole.saturating_add(other.whole.get()),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_share_of_an_empty_whole_is_none() {
        assert_eq!(Share::of(0, 0), None);
    }

    #[test]
    fn a_part_larger_than_its_whole_is_no_share() {
        assert_eq!(Share::of(4, 3), None);
    }

    #[test]
    fn a_share_split_from_its_rest_is_part_of_both() {
        assert_eq!(Share::split(1, 3), Share::of(1, 4));
    }

    #[test]
    fn a_split_of_nothing_is_none() {
        assert_eq!(Share::split(0, 0), None);
    }

    #[test]
    fn shares_add_their_parts_and_their_wholes() {
        let sum = Share::of(1, 4).unwrap() + Share::of(2, 3).unwrap();
        assert_eq!(Some(sum), Share::of(3, 7));
    }

    fn reaches_a_third(part: u32, whole: u32) -> bool {
        Share::of(part, whole).unwrap().reaches_one_in(3)
    }

    #[test]
    fn a_share_reaches_a_fraction_it_equals() {
        assert!(reaches_a_third(16, 48));
    }

    #[test]
    fn a_share_one_below_a_fraction_does_not_reach_it() {
        assert!(!reaches_a_third(15, 48));
    }

    #[test]
    fn reaching_holds_for_the_largest_counts() {
        assert!(Share::of(u32::MAX, u32::MAX).unwrap().reaches_one_in(3));
    }
}
