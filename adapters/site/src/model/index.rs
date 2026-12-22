use std::collections::BTreeMap;

use midiremap_kit::engine::{Catalog, EngineMap};

use super::{
    error::BuildError,
    links::EngineLink,
    pair::{summary, PairPage, PairSummary},
};

pub struct MatrixRow {
    pub engine: EngineLink,
    /// The pair from this row's engine to each column's, none where the two are the same.
    pub cells: Vec<Option<PairSummary>>,
}

/// An engine with how many notes it plays.
pub struct EngineCount {
    pub link: EngineLink,
    pub notes: usize,
}

/// Another mapping of a listed engine, named by how its mapping differs.
pub struct VariantLink {
    pub link: EngineLink,
    pub label: String,
}

/// An engine as a list shows it: its link, then the other mappings of it.
pub struct ListedEngine {
    pub link: EngineLink,
    pub variants: Vec<VariantLink>,
}

impl ListedEngine {
    fn of(catalog: &Catalog, map: &EngineMap) -> Self {
        Self {
            link: EngineLink::of(map),
            variants: catalog
                .variants(map)
                .map(|(label, v)| VariantLink {
                    link: EngineLink::of(v),
                    label: label.to_owned(),
                })
                .collect(),
        }
    }

    /// Lower-case text the list filters match against: the engine's and its variants'.
    pub fn search(&self) -> String {
        std::iter::once(self.link.search())
            .chain(self.variants.iter().map(|v| v.link.search()))
            .collect::<Vec<_>>()
            .join(" ")
    }
}

/// Engines of a vendor that makes at least two of them.
pub struct VendorGroup {
    pub name: String,
    pub engines: Vec<ListedEngine>,
}

pub struct IndexPage {
    /// The hubs, in the catalog's order.
    pub hubs: Vec<EngineCount>,
    pub columns: Vec<String>,
    pub matrix: Vec<MatrixRow>,
    pub vendors: Vec<VendorGroup>,
    /// The engines without a vendor group: no vendor, or a vendor that makes no other engine.
    pub more: Vec<ListedEngine>,
    /// Every engine that is no variant of another, by name, with its variants.
    pub listed: Vec<ListedEngine>,
    /// How many engines have a page.
    pub engine_count: usize,
}

impl IndexPage {
    /// The hubs' links, in the catalog's order.
    pub fn hub_links(&self) -> Vec<&EngineLink> {
        self.hubs.iter().map(|m| &m.link).collect()
    }
}

pub(super) fn matrix(
    hubs: &[&EngineMap],
    pairs: &[PairPage],
) -> Result<Vec<MatrixRow>, BuildError> {
    hubs.iter()
        .map(|s| {
            Ok(MatrixRow {
                engine: EngineLink::of(s),
                cells: hubs
                    .iter()
                    .map(|t| {
                        (t.id() != s.id())
                            .then(|| summary(pairs, s.id(), t.id()))
                            .transpose()
                    })
                    .collect::<Result<_, _>>()?,
            })
        })
        .collect()
}

pub(super) fn listed(catalog: &Catalog, maps: &[&EngineMap]) -> Vec<ListedEngine> {
    maps.iter()
        .filter(|m| catalog.base_of(m).is_none())
        .map(|m| ListedEngine::of(catalog, m))
        .collect()
}

/// How many listed engines a vendor needs for a group of its own on the index.
const VENDOR_GROUP_MIN: usize = 2;

pub(super) fn vendor_groups(listed: Vec<ListedEngine>) -> (Vec<VendorGroup>, Vec<ListedEngine>) {
    let mut by_vendor: BTreeMap<(String, String), Vec<ListedEngine>> = BTreeMap::new();
    let mut more = Vec::new();
    for engine in listed {
        match engine.link.vendor.clone() {
            Some(vendor) => by_vendor
                .entry((vendor.to_lowercase(), vendor))
                .or_default()
                .push(engine),
            None => more.push(engine),
        }
    }
    let (groups, singles): (Vec<_>, Vec<_>) = by_vendor
        .into_iter()
        .partition(|(_, engines)| engines.len() >= VENDOR_GROUP_MIN);
    more.extend(singles.into_iter().flat_map(|(_, engines)| engines));
    let groups = groups
        .into_iter()
        .map(|((_, name), engines)| VendorGroup { name, engines })
        .collect();
    more.sort_by_cached_key(|e| (e.link.name.to_lowercase(), e.link.id.clone()));
    (groups, more)
}
