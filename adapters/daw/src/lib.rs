//! The files other programs read. No crate writes an Ableton rack, a Cubase drum map, a Studio One
//! pitch list, a Reaper note-name list or a Logic Pro pattern; the bytes go through `quick-xml` and
//! `plist`.
//!
//! The modules use each other in one order, lowest first, held by review: `credit`, `packing` and
//! `xml` use no other module, `file` uses `credit`, and `formats`, `logic` and `ableton`, which
//! write the files, use what they need of these.

#![warn(unreachable_pub)]

mod ableton;
mod credit;
mod file;
mod formats;
mod logic;
mod packing;
mod xml;

use midiremap_kit::engine::EngineMap;
use strum::VariantArray;

pub use self::{
    ableton::{rack_file, RackFile},
    credit::{SITE_DOMAIN, SITE_NAME},
    file::FileStem,
    packing::Packing,
};

/// A DAW that reads a file naming the notes of a drum engine.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, VariantArray)]
pub enum Daw {
    Reaper,
    Cubase,
    StudioOne,
    AbletonLive,
    Logic,
}

/// A DAW's drum map file: the DAW's names, the file's extension, how the file stores its
/// text and how that text is written for an engine.
struct Format {
    key: &'static str,
    name: &'static str,
    extension: &'static str,
    packing: Packing,
    write: fn(&EngineMap) -> String,
}

impl Daw {
    /// Every DAW, in the order the site lists them.
    pub const ALL: &[Self] = Self::VARIANTS;

    fn format(self) -> Format {
        match self {
            Daw::Reaper => Format {
                key: "reaper",
                name: "Reaper",
                extension: "txt",
                packing: Packing::Text,
                write: formats::reaper,
            },
            Daw::Cubase => Format {
                key: "cubase",
                name: "Cubase",
                extension: "drm",
                packing: Packing::Text,
                write: formats::cubase,
            },
            Daw::StudioOne => Format {
                key: "studio-one",
                name: "Studio One",
                extension: "pitchlist",
                packing: Packing::Text,
                write: formats::studio_one,
            },
            Daw::AbletonLive => Format {
                key: "ableton",
                name: "Ableton Live",
                extension: ableton::ADG_EXTENSION,
                packing: ableton::ADG_PACKING,
                write: ableton::note_name_rack,
            },
            Daw::Logic => Format {
                key: "logic",
                name: "Logic Pro",
                extension: "pattern",
                packing: Packing::Text,
                write: logic::step_sequencer,
            },
        }
    }

    /// The id links, file names and usage stats use, such as `studio-one`.
    pub fn key(self) -> &'static str {
        self.format().key
    }

    pub fn name(self) -> &'static str {
        self.format().name
    }

    /// The extension the DAW expects on the file.
    pub fn extension(self) -> &'static str {
        self.format().extension
    }

    /// How the file stores the text [`Daw::drum_map`] gives.
    pub fn packing(self) -> Packing {
        self.format().packing
    }

    /// The file that names every note `map` plays, in this DAW's format: Reaper MIDI note
    /// names, a Cubase drum map, a Studio One pitch list, an Ableton Live names rack or a Logic Pro
    /// Step Sequencer template, before [`Daw::packing`] packs it. The file credits the site
    /// where the format has a place for it: Reaper's header and the Ableton rack's Info text
    /// carry [`SITE_DOMAIN`], a Cubase map's name
    /// [`SITE_NAME`].
    pub fn drum_map(self, map: &EngineMap) -> String {
        (self.format().write)(map)
    }
}
