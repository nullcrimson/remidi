//! The drum-engine remapper: a MIDI file as tracks and channels (`midi`) and the parts of a
//! file (`parts`), what a file plays (`inspect`), the conversion (`convert`) and the files
//! written for other programs (`files`, `xml`), over the drum crates (`midiremap-kit`,
//! `midiremap-mapping`). It is the one crate the CLI, the WASM bindings and the site depend
//! on, and re-exports the API they use.
//!
//! The folders use each other in one order, lowest first. Cargo holds only the edges between
//! crates, so this order is held by review:
//!
//! - `midi`, `xml` and `share` use no other folder, and `midi` and `parts` never name a drum;
//! - `parts` uses `midi`;
//! - `inspect` uses `midi`, `parts` and `share`;
//! - `convert` uses `inspect` and what it uses;
//! - `files` uses `midi` and `xml`, and outside its tests neither `inspect` nor `convert`.

#![warn(unreachable_pub)]

mod convert;
mod files;
mod inspect;
mod midi;
mod parts;
mod share;
mod xml;

pub use convert::{
    convert, Conversion, Converted, FallbackTally, Loss, Report, Unmapped, UnmappedFate,
};
pub use files::{
    parse_preset, rack_file, sample_file, Daw, FileStem, LoadedPreset, Packing, PresetError,
    PresetName, RackFile, SavedPreset, SkippedEdit, SITE_DOMAIN, SITE_NAME,
};
pub use inspect::{
    auto_question, note_hits, part_summaries, source_advice, Advised, AutoQuestion, Known, Lacks,
    Named, NoteHits, PartSummary, PlayedDrum, Plays, QuestionReason, SourceAdvice,
};
pub use midiremap_kit::{
    canon::{Canon, CanonEntry, CanonParseError, Family},
    engine::{Catalog, Drum, EngineId, EngineMap, Hub, MapError},
};
pub use midiremap_mapping::{
    resolve_on, Landing, Mapping, MissingDrums, MissingDrumsParseError, Outcome, Overrides,
    StandIn, Unrecognized, UnrecognizedParseError, VoicePlan,
};
pub use midiremap_note::{Note, NoteParseError, OctaveBase};

pub use self::{
    midi::{Bar, Channel, CodecError, Damage, Position, Tick, TrackNo},
    parts::{
        AskReason, ChannelScope, ChannelScopeError, ConvertError, NoParts, Part, PartError,
        PartSet, Parts, Selection,
    },
};
