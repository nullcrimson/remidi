mod channel;
mod codec;
mod event;
mod meter;
mod track;

#[cfg(test)]
pub(crate) use self::event::{channel_from_wire, note_from_key};
pub use self::{
    channel::Channel,
    codec::{CodecError, Damage},
    meter::{Bar, Position, Tick},
    track::TrackNo,
};
pub(crate) use self::{
    channel::ChannelFilter,
    codec::{parse, write},
    event::{channel_wire, hit, note_key, NoteEvent, Release, Touch},
    meter::ticks,
    track::{is_closed, track_at, END_OF_TRACK},
};
