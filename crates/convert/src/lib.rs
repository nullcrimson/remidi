//! A drum MIDI file read, asked about and converted, over the drum crates (`midiremap-kit`,
//! `midiremap-mapping`): the file as tracks and channels (`midi`), its parts (`parts`), what it
//! plays (`inspect`), the conversion (`convert`), and the two files of our own, the preset
//! (`preset`) and the sample groove (`sample`).
//!
//! The modules use each other in one order, lowest first. Cargo holds only the edges between
//! crates, so this order is held by review:
//!
//! - `midi` and `share` use no other module, and `midi` never names a drum;
//! - `parts` uses `midi`, and of the drums the source engine or the mapping, asked what a note plays;
//! - `inspect` uses `midi`, `parts` and `share`;
//! - `convert` uses `inspect` and what it uses;
//! - `sample` uses `midi`, and `preset` no other module.

#![warn(unreachable_pub)]

mod convert;
mod inspect;
mod midi;
mod parts;
mod preset;
mod sample;
mod share;

pub use convert::{
    convert, Conversion, Converted, FallbackTally, Loss, Report, Unmapped, UnmappedFate,
};
pub use inspect::{
    auto_question, note_hits, source_advice, Advised, AutoQuestion, Lacks, Named, NoteHits,
    PartSummary, PlayedDrum, Plays, SourceAdvice,
};

pub use self::{
    midi::{Bar, Channel, CodecError, Damage, Position, Tick, TrackNo},
    parts::{
        AskReason, ChannelScope, ChannelScopeError, ConvertError, Known, NoParts, Part, PartError,
        Parts, Selection,
    },
    preset::{parse_preset, LoadedPreset, PresetError, PresetName, SavedPreset, SkippedEdit},
    sample::sample_file,
};
