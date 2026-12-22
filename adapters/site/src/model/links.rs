use midiremap_daw::{Daw, FileStem};
use midiremap_kit::engine::EngineMap;

use crate::address::{drum_map_href, engine_href, note_map_href, pair_href, SitePath};

/// A conversion with its own pair page: source, then target.
pub(super) type Route<'a> = (&'a EngineMap, &'a EngineMap);

pub(super) fn slug(id: &str) -> String {
    id.replace('_', "-")
}

pub(super) fn pair_slug(src: &str, tgt: &str) -> String {
    format!("{}-to-{}", slug(src), slug(tgt))
}

/// A pair as its pages name it: source → target.
pub fn pair_title(src: &str, tgt: &str) -> String {
    format!("{src} → {tgt}")
}

pub struct EngineLink {
    pub id: String,
    pub slug: String,
    pub name: String,
    /// The engine's full name, when its name is a shorter one.
    pub full_name: Option<String>,
    pub vendor: Option<String>,
}

impl EngineLink {
    pub(super) fn of(map: &EngineMap) -> Self {
        Self {
            id: map.id().to_owned(),
            slug: slug(map.id()),
            name: map.display_name().to_string(),
            full_name: map.full_name().map(str::to_owned),
            vendor: map.vendor().map(str::to_owned),
        }
    }

    pub fn href(&self) -> SitePath {
        engine_href(&self.slug)
    }

    /// The engine's DAW drum maps, one per DAW.
    pub fn drum_maps(&self) -> Vec<DrumMapLink> {
        Daw::ALL
            .iter()
            .map(|&daw| DrumMapLink {
                daw,
                file: Download {
                    href: drum_map_href(&self.slug, daw),
                    file_name: FileStem::credited(&self.name).with_extension(daw.extension()),
                },
            })
            .collect()
    }

    /// The engine's printable note map.
    pub fn note_map(&self) -> Download {
        Download {
            href: note_map_href(&self.slug),
            file_name: FileStem::credited(&format!("{} note map", self.name)).with_extension("pdf"),
        }
    }

    /// Lower-case text the index filter matches against.
    pub fn search(&self) -> String {
        [
            Some(&self.name),
            self.full_name.as_ref(),
            self.vendor.as_ref(),
        ]
        .into_iter()
        .flatten()
        .map(String::as_str)
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase()
    }
}

/// A file the site serves for download.
pub struct Download {
    pub href: SitePath,
    /// The name the browser saves the file under.
    pub file_name: String,
}

/// A download of one engine's drum map for one DAW.
pub struct DrumMapLink {
    pub daw: Daw,
    pub file: Download,
}

#[derive(Clone)]
pub struct PairLink {
    pub slug: String,
    pub src_name: String,
    pub tgt_name: String,
}

impl PairLink {
    pub(super) fn of(src: &EngineMap, tgt: &EngineMap) -> Self {
        Self {
            slug: pair_slug(src.id(), tgt.id()),
            src_name: src.display_name().to_string(),
            tgt_name: tgt.display_name().to_string(),
        }
    }

    pub fn href(&self) -> SitePath {
        pair_href(&self.slug)
    }

    /// The pair as its pages name it: source → target.
    pub fn title(&self) -> String {
        pair_title(&self.src_name, &self.tgt_name)
    }
}
