use std::fmt;

use midly::num::u4;
use serde::{de, Deserialize, Deserializer, Serialize, Serializer};

/// A MIDI channel, held as a file stores it and numbered `1..=16` as people count them.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify), tsify(type = "number"))]
pub struct Channel(pub(super) u4);

impl Serialize for Channel {
    fn serialize<S: Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        s.serialize_u8(self.number())
    }
}

impl<'de> Deserialize<'de> for Channel {
    fn deserialize<D: Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        let n = u8::deserialize(d)?;
        Self::new(n).ok_or_else(|| de::Error::custom(format!("channel must be 1-16, got {n}")))
    }
}

impl Channel {
    /// Channel 10, where General MIDI puts drums.
    pub(crate) const DRUMS: Self = Self(u4::new(9));

    pub(crate) fn new(n: u8) -> Option<Self> {
        n.checked_sub(1).and_then(u4::try_from).map(Self)
    }

    fn number(self) -> u8 {
        self.0.as_int() + 1
    }
}

impl fmt::Display for Channel {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        self.number().fmt(f)
    }
}

/// The channels one track's conversion rewrites: a set of the sixteen, one bit each.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) struct ChannelFilter(u16);

impl ChannelFilter {
    pub(crate) const ALL: Self = Self(u16::MAX);
    pub(crate) const NONE: Self = Self(0);

    pub(crate) fn with(self, channel: Channel) -> Self {
        Self(self.0 | Self::bit(channel))
    }

    pub(crate) fn accepts(self, channel: Channel) -> bool {
        self.0 & Self::bit(channel) != 0
    }

    fn bit(channel: Channel) -> u16 {
        1 << channel.0.as_int()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_channel_outside_one_to_sixteen_is_rejected() {
        assert_eq!(Channel::new(0), None);
        assert_eq!(Channel::new(17), None);
    }

    #[test]
    fn a_channel_from_one_to_sixteen_is_accepted() {
        assert_eq!(Channel::new(1).map(|c| c.to_string()), Some("1".into()));
        assert_eq!(Channel::new(16).map(|c| c.to_string()), Some("16".into()));
    }
}
