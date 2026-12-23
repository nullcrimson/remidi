//! What the site has: its engines, the conversions between them and their files, by address. It
//! holds no words and no markup.
//!
//! The modules use each other in one order, lowest first: `links`, `rows`, `tally`, `pair`,
//! `engine`, `index`.

mod engine;
mod error;
mod index;
mod links;
mod pair;
mod rows;
mod tally;
#[cfg(test)]
mod tests;

use std::collections::HashSet;

use midiremap_daw::Daw;
use midiremap_kit::engine::{Catalog, EngineMap};

#[cfg(test)]
pub use self::tally::Counts;
use self::{
    engine::engine_page,
    index::{listed, matrix, vendor_groups, EngineCount},
    links::{slug, Route},
    pair::{pair_page, summaries},
};
pub use self::{
    engine::EnginePage,
    error::BuildError,
    index::IndexPage,
    links::{EngineLink, PairLink},
    pair::{PairPage, PairSummary},
    rows::{EngineRow, FamilyGroup, NoteRole},
    tally::Tally,
};
use crate::{
    address::{drum_map_href, Page, SitePath, StaticPage, POPULAR},
    words::SectionKey,
};

/// The engines every other engine gets a pair page to, in the order its page offers them.
pub const TARGETS: [&str; 5] = [
    "ezdrummer",
    "superior_drummer3",
    "general_midi",
    "guitar_pro",
    "ggd_invasion",
];

pub const EXCLUDED_IDS: [&str; 1] = ["midiremap_standard"];

pub struct Site {
    pub index: IndexPage,
    pub engines: Vec<EnginePage>,
    pub pairs: Vec<PairPage>,
    /// The conversions the converter's page links, in `content/structure.json` order.
    pub popular: Vec<PairSummary>,
    /// Every engine's drum map in every DAW's format, by address, packed as the DAW reads it.
    pub drum_map_files: Vec<(SitePath, Vec<u8>)>,
    /// Every pair page's Ableton rack, by address, packed as Live reads it.
    pub rack_files: Vec<(SitePath, Vec<u8>)>,
}

impl Site {
    /// Every page of the site, as routing sees it: the converter, the note-map and drum-map
    /// indexes, each engine and pair page, each document section and the thank-you page.
    pub fn pages(&self) -> Vec<Page> {
        let generated = [StaticPage::NoteMaps, StaticPage::DrumMaps]
            .into_iter()
            .chain(self.engines.iter().map(EnginePage::page))
            .chain(self.pairs.iter().map(PairPage::page))
            .chain(SectionKey::ALL.iter().map(|&k| StaticPage::Section(k)))
            .chain([StaticPage::Thanks]);
        [Page::Converter]
            .into_iter()
            .chain(generated.map(Page::from))
            .collect()
    }
}

/// Fails on two engines whose ids give the same slug.
fn unique_slugs(maps: &[&EngineMap]) -> Result<(), BuildError> {
    let mut seen = HashSet::new();
    maps.iter()
        .map(|m| slug(m.id()))
        .try_for_each(|s| match seen.insert(s.clone()) {
            true => Ok(()),
            false => Err(BuildError::SlugCollision(s)),
        })
}

/// The pairs with a page: every hub to every other hub, and every other engine to each
/// target.
fn routes<'a>(
    hubs: &[&'a EngineMap],
    targets: &[&'a EngineMap],
    maps: &[&'a EngineMap],
) -> Vec<Route<'a>> {
    let among_hubs = hubs.iter().flat_map(|&s| {
        hubs.iter()
            .filter(move |t| t.id() != s.id())
            .map(move |&t| (s, t))
    });
    let wide = maps
        .iter()
        .filter(|m| hubs.iter().all(|h| h.id() != m.id()))
        .flat_map(|&s| targets.iter().map(move |&t| (s, t)));
    among_hubs.chain(wide).collect()
}

fn lookup<'a>(catalog: &'a Catalog, id: &str) -> Result<&'a EngineMap, BuildError> {
    catalog
        .get(id)
        .ok_or_else(|| BuildError::UnknownEngine(id.to_string()))
}

fn sort_by_name(maps: &mut [&EngineMap]) {
    maps.sort_by_cached_key(|m| (m.display_name().to_lowercase(), m.id().to_owned()));
}

impl Site {
    pub fn build(catalog: &Catalog) -> Result<Site, BuildError> {
        let declared = catalog.hubs();
        let hubs: Vec<&EngineMap> = declared.iter().map(|&(engine, _)| engine).collect();
        let targets = TARGETS
            .iter()
            .map(|id| lookup(catalog, id))
            .collect::<Result<Vec<_>, _>>()?;
        for id in EXCLUDED_IDS {
            lookup(catalog, id)?;
        }
        let mut maps: Vec<&EngineMap> = catalog
            .engines()
            .filter(|m| !EXCLUDED_IDS.contains(&m.id()))
            .collect();
        sort_by_name(&mut maps);

        unique_slugs(&maps)?;
        let routes = routes(&hubs, &targets, &maps);

        let engines = maps
            .iter()
            .map(|m| engine_page(m, &routes, &targets))
            .collect();
        let drum_map_files = maps
            .iter()
            .flat_map(|m| {
                Daw::ALL.iter().map(|&daw| {
                    (
                        drum_map_href(&slug(m.id()), daw),
                        daw.packing().pack(daw.drum_map(m)),
                    )
                })
            })
            .collect();
        let (pairs, rack_files): (Vec<PairPage>, Vec<_>) = routes
            .iter()
            .map(|&(s, t)| pair_page(s, t, &routes))
            .unzip();
        let (vendors, more) = vendor_groups(listed(catalog, &maps));
        let index = IndexPage {
            hubs: hubs
                .iter()
                .map(|m| EngineCount {
                    link: EngineLink::of(m),
                    notes: m.source_notes().len(),
                })
                .collect(),
            columns: declared
                .iter()
                .map(|(_, hub)| hub.column().to_owned())
                .collect(),
            matrix: matrix(&hubs, &pairs)?,
            vendors,
            more,
            listed: listed(catalog, &maps),
            engine_count: maps.len(),
        };
        Ok(Site {
            index,
            engines,
            popular: summaries(&pairs, POPULAR)?,
            pairs,
            drum_map_files,
            rack_files,
        })
    }

    /// The drum maps and the racks, by address.
    pub fn files(&self) -> impl Iterator<Item = &(SitePath, Vec<u8>)> {
        self.drum_map_files.iter().chain(&self.rack_files)
    }
}
