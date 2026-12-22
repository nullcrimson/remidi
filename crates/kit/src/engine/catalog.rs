use std::{
    collections::{BTreeMap, HashMap},
    sync::LazyLock,
};

use super::{
    map::{many_from_json, EngineMap, MapError, Variant},
    standing::Hub,
};

const EMBEDDED: &str = include_str!(concat!(env!("OUT_DIR"), "/engines.json"));

static SHARED: LazyLock<Catalog> = LazyLock::new(Catalog::builtin);

/// Engine maps keyed by engine id, in id order; former ids resolve through each map's
/// aliases.
pub struct Catalog {
    maps: BTreeMap<String, EngineMap>,
    aliases: HashMap<String, String>,
}

impl Catalog {
    /// Every `engines/*.toml`, embedded at build time.
    pub fn builtin() -> Self {
        embedded().expect("the embedded engine maps load, as every_embedded_engine_loads proves")
    }

    /// The builtin catalog, parsed once per process.
    pub fn shared() -> &'static Self {
        &SHARED
    }

    /// Later maps with the same id replace earlier ones; fails on an alias that is also an
    /// engine id or belongs to two engines, and on a variant of an engine that is missing or
    /// is itself a variant. A variant of an engine with a short name is named after it.
    pub fn from_maps(maps: impl IntoIterator<Item = EngineMap>) -> Result<Self, MapError> {
        let mut maps: BTreeMap<String, EngineMap> =
            maps.into_iter().map(|m| (m.id().to_owned(), m)).collect();
        let mut aliases = HashMap::new();
        for (id, map) in &maps {
            for alias in map.aliases() {
                if maps.contains_key(alias) || aliases.insert(alias.clone(), id.clone()).is_some() {
                    return Err(MapError::AliasCollision(alias.clone()));
                }
            }
        }
        let mut base_short_names = Vec::new();
        for (id, map) in &maps {
            let Some(of) = map.variant().map(Variant::of) else {
                continue;
            };
            let base = maps.get(of).ok_or_else(|| MapError::UnknownVariantBase {
                variant: id.clone(),
                of: of.to_owned(),
            })?;
            if base.variant().is_some() {
                return Err(MapError::VariantOfVariant(id.clone()));
            }
            base_short_names.push(base.short_name().cloned());
        }
        let variants = maps.values_mut().filter(|m| m.variant().is_some());
        for (variant, base_short_name) in variants.zip(base_short_names) {
            variant.name_after(base_short_name.as_ref());
        }
        Ok(Self { maps, aliases })
    }

    /// The engines that are other mappings of `base`, each after its label, in id order.
    pub fn variants<'a>(
        &'a self,
        base: &'a EngineMap,
    ) -> impl Iterator<Item = (&'a str, &'a EngineMap)> {
        self.maps.values().filter_map(move |m| {
            m.variant()
                .filter(|v| v.of() == base.id())
                .map(|v| (v.label(), m))
        })
    }

    /// The engine `map` is another mapping of, when it is a variant.
    pub fn base_of(&self, map: &EngineMap) -> Option<&EngineMap> {
        map.variant().and_then(|v| self.maps.get(v.of()))
    }

    /// Adds a user map from JSON; it shadows a builtin with the same id.
    pub fn with_user_json(self, json: &str) -> Result<Self, MapError> {
        let map = EngineMap::from_json(json)?;
        Self::from_maps(self.maps.into_values().chain([map]))
    }

    /// An engine by id, or by one of its former ids.
    pub fn get(&self, id: &str) -> Option<&EngineMap> {
        self.maps
            .get(id)
            .or_else(|| self.aliases.get(id).and_then(|real| self.maps.get(real)))
    }

    /// The current id for an id or a former id.
    pub fn canonical_id(&self, id: &str) -> Option<&str> {
        self.get(id).map(EngineMap::id)
    }

    /// Every engine id, sorted.
    pub fn ids(&self) -> impl Iterator<Item = &str> {
        self.maps.keys().map(String::as_str)
    }

    /// Every engine, sorted by id.
    pub fn engines(&self) -> impl Iterator<Item = &EngineMap> {
        self.maps.values()
    }

    /// The hubs, the popular engines that get pair pages to each other: the engines whose file
    /// declares a hub, in the order their hubs give, then by id.
    pub fn hubs(&self) -> Vec<(&EngineMap, &Hub)> {
        let mut hubs: Vec<_> = self
            .engines()
            .filter_map(|engine| engine.hub().map(|hub| (engine, hub)))
            .collect();
        hubs.sort_by_key(|(_, hub)| hub.order());
        hubs
    }
}

fn embedded() -> Result<Catalog, MapError> {
    Catalog::from_maps(many_from_json(EMBEDDED)?)
}

#[cfg(test)]
mod tests {
    use std::collections::HashSet;

    use midiremap_note::n;
    use midiremap_testkit::engine_json;

    use super::*;
    use crate::{
        canon::{k, Canon, Rung},
        engine::HatLadder,
    };

    #[test]
    fn a_mapping_variant_opens_its_hat_like_its_base_kit() {
        let catalog = Catalog::builtin();
        let differ: Vec<&str> = catalog
            .engines()
            .filter_map(|v| Some((v, catalog.get(v.variant()?.of())?)))
            .filter(|(v, base)| {
                let base_main = base.hat_ladder().map(HatLadder::main);
                let plays = |l| {
                    v.drums().iter().any(|d| {
                        d.entry.canon().rung().map(|(rung, _)| rung) == Some(Rung::Level(l))
                    })
                };
                base_main.is_some_and(plays) && v.hat_ladder().map(HatLadder::main) != base_main
            })
            .map(|(v, _)| v.id())
            .collect();
        assert_eq!(differ, Vec::<&str>::new());
    }

    #[test]
    fn a_mapping_variant_plays_only_drums_its_base_kit_plays() {
        let catalog = Catalog::builtin();
        let added: Vec<String> = catalog
            .engines()
            .filter_map(|v| Some((v, catalog.get(v.variant()?.of())?)))
            .flat_map(|(v, base)| {
                let own: HashSet<Canon> = base.decodings().map(|(_, canon)| canon).collect();
                v.decodings()
                    .filter(|(_, canon)| !own.contains(canon))
                    .map(|(note, canon)| format!("{} {canon} on {note}", v.id()))
                    .collect::<Vec<_>>()
            })
            .collect();
        assert_eq!(added, Vec::<String>::new());
    }

    #[test]
    fn layered_override_shadows_base() {
        let json = r#"{"id":"ezdrummer","name":"Custom EZD","notes":[{"note":35,"canon":"kick.main","primary":true}]}"#;
        let p = Catalog::builtin().with_user_json(json).unwrap();
        let ezd = p.get("ezdrummer").unwrap();
        assert_eq!(ezd.display_name(), "Custom EZD");
        assert_eq!(ezd.encode(k("kick.main")), Some(n(35)));
    }

    #[test]
    fn layered_falls_through_to_base() {
        let json = r#"{"id":"custom","name":"Custom","notes":[{"note":60,"canon":"kick.main","primary":true}]}"#;
        let p = Catalog::builtin().with_user_json(json).unwrap();
        assert_eq!(
            p.get("ggd_invasion").unwrap().decode(n(24)),
            Some(k("kick.main"))
        );
    }

    #[test]
    fn layered_serves_the_added_engine() {
        let json = r#"{"id":"custom","name":"Custom","notes":[{"note":60,"canon":"kick.main","primary":true}]}"#;
        let p = Catalog::builtin().with_user_json(json).unwrap();
        assert!(p.get("custom").is_some());
    }

    fn catalog_with_an_alias() -> Catalog {
        let json = r#"{"id":"custom","name":"Custom","aliases":["legacy_kit"],"notes":[{"note":60,"canon":"kick.main","primary":true}]}"#;
        Catalog::builtin().with_user_json(json).unwrap()
    }

    #[test]
    fn an_alias_resolves_to_its_engine() {
        let p = catalog_with_an_alias();
        assert_eq!(p.get("legacy_kit").map(EngineMap::id), Some("custom"));
    }

    #[test]
    fn canonical_id_resolves_an_alias() {
        let p = catalog_with_an_alias();
        assert_eq!(p.canonical_id("legacy_kit"), Some("custom"));
    }

    #[test]
    fn canonical_id_keeps_an_engine_id() {
        let p = catalog_with_an_alias();
        assert_eq!(p.canonical_id("custom"), Some("custom"));
    }

    #[test]
    fn canonical_id_of_an_unknown_name_is_none() {
        let p = catalog_with_an_alias();
        assert_eq!(p.canonical_id("nope"), None);
    }

    #[test]
    fn an_alias_is_not_listed_among_the_ids() {
        let p = catalog_with_an_alias();
        assert!(!p.ids().any(|id| id == "legacy_kit"));
    }

    #[test]
    fn an_alias_may_not_shadow_an_engine_id() {
        let json = r#"{"id":"custom","name":"Custom","aliases":["ezdrummer"],"notes":[{"note":60,"canon":"kick.main","primary":true}]}"#;
        assert!(matches!(
            Catalog::builtin().with_user_json(json),
            Err(MapError::AliasCollision(alias)) if alias == "ezdrummer"
        ));
    }

    #[test]
    fn every_embedded_engine_loads() {
        assert!(embedded().is_ok());
    }

    #[test]
    fn layered_ids_are_union() {
        let json = r#"{"id":"custom","name":"Custom","notes":[{"note":60,"canon":"kick.main","primary":true}]}"#;
        let p = Catalog::builtin().with_user_json(json).unwrap();
        let n = Catalog::builtin().ids().count();
        assert_eq!(p.ids().count(), n + 1);
    }

    #[test]
    fn ids_come_sorted() {
        let c = catalog_with_aaa_first();
        assert!(c.ids().is_sorted());
        assert_eq!(c.ids().next(), Some("aaa_first"));
    }

    #[test]
    fn engines_come_in_id_order() {
        let c = catalog_with_aaa_first();
        assert!(c.engines().map(EngineMap::id).eq(c.ids()));
    }

    fn catalog_with_aaa_first() -> Catalog {
        let json = r#"{"id":"aaa_first","name":"First","notes":[{"note":60,"canon":"kick.main","primary":true}]}"#;
        Catalog::builtin().with_user_json(json).unwrap()
    }

    #[test]
    fn shared_is_parsed_once() {
        let shared = Catalog::shared();
        assert!(std::ptr::eq(shared, Catalog::shared()));
    }

    #[test]
    fn shared_holds_the_builtin_engines() {
        let shared = Catalog::shared();
        assert!(shared.ids().eq(Catalog::builtin().ids()));
    }

    fn kit(id: &str, variant_of: Option<&str>) -> EngineMap {
        let mut json = engine_json(id, &[(36, "kick.main")]);
        if let Some(of) = variant_of {
            json["name"] = format!("{id} (Mapping '{id}')").into();
            json["variant"] = serde_json::json!({ "of": of });
        }
        EngineMap::from_json(&json.to_string()).unwrap()
    }

    #[test]
    fn variants_of_a_base_are_listed_in_id_order() {
        let c = Catalog::from_maps([
            kit("base_gm", Some("base")),
            kit("base", None),
            kit("base_ggd", Some("base")),
        ])
        .unwrap();
        let base = c.get("base").unwrap();
        let ids: Vec<&str> = c.variants(base).map(|(_, m)| m.id()).collect();
        assert_eq!(ids, ["base_ggd", "base_gm"]);
    }

    #[test]
    fn variants_of_a_base_come_with_their_labels() {
        let c = Catalog::from_maps([kit("base", None), kit("base_gm", Some("base"))]).unwrap();
        let labels: Vec<&str> = c
            .variants(c.get("base").unwrap())
            .map(|(label, _)| label)
            .collect();
        assert_eq!(labels, ["Mapping 'base_gm'"]);
    }

    #[test]
    fn base_of_a_variant_is_its_base() {
        let c = Catalog::from_maps([kit("base", None), kit("base_gm", Some("base"))]).unwrap();
        let variant = c.get("base_gm").unwrap();
        assert_eq!(c.base_of(variant).map(EngineMap::id), Some("base"));
    }

    #[test]
    fn a_base_has_no_base() {
        let c = Catalog::from_maps([kit("base", None), kit("base_gm", Some("base"))]).unwrap();
        assert!(c.base_of(c.get("base").unwrap()).is_none());
    }

    #[test]
    fn a_variant_has_no_variants() {
        let c = Catalog::from_maps([kit("base", None), kit("base_gm", Some("base"))]).unwrap();
        assert_eq!(c.variants(c.get("base_gm").unwrap()).count(), 0);
    }

    #[test]
    fn an_unknown_variant_base_is_an_error() {
        assert!(matches!(
            Catalog::from_maps([kit("base_gm", Some("base"))]),
            Err(MapError::UnknownVariantBase { variant, of }) if variant == "base_gm" && of == "base"
        ));
    }

    #[test]
    fn a_variant_of_a_variant_is_an_error() {
        assert!(matches!(
            Catalog::from_maps([
                kit("base", None),
                kit("base_gm", Some("base")),
                kit("base_gm_ggd", Some("base_gm")),
            ]),
            Err(MapError::VariantOfVariant(id)) if id == "base_gm_ggd"
        ));
    }

    fn short_named(id: &str, short_name: &str) -> EngineMap {
        let mut json = engine_json(id, &[(36, "kick.main")]);
        json["short_name"] = short_name.into();
        EngineMap::from_json(&json.to_string()).unwrap()
    }

    #[test]
    fn a_variant_is_named_after_its_bases_short_name() {
        let c = Catalog::from_maps([short_named("base", "Base"), kit("base_gm", Some("base"))])
            .unwrap();
        let variant = c.get("base_gm").unwrap();
        assert_eq!(variant.display_name(), "Base (base_gm)");
        assert_eq!(variant.full_name(), Some("base_gm (Mapping 'base_gm')"));
    }

    #[test]
    fn a_variant_of_a_base_without_a_short_name_keeps_its_name() {
        let c = Catalog::from_maps([kit("base", None), kit("base_gm", Some("base"))]).unwrap();
        let variant = c.get("base_gm").unwrap();
        assert_eq!(variant.display_name(), "base_gm (Mapping 'base_gm')");
        assert_eq!(variant.full_name(), None);
    }

    #[test]
    fn a_variant_follows_a_base_that_loses_its_short_name() {
        let named = Catalog::from_maps([short_named("base", "Base"), kit("base_gm", Some("base"))])
            .unwrap();
        let c = named
            .with_user_json(&engine_json("base", &[(36, "kick.main")]).to_string())
            .unwrap();
        assert_eq!(c.get("base_gm").unwrap().full_name(), None);
    }

    #[test]
    fn no_two_builtin_engines_share_a_display_name() {
        let mut seen = std::collections::HashSet::new();
        let shared: Vec<&str> = Catalog::shared()
            .engines()
            .map(EngineMap::display_name)
            .filter(|name| !seen.insert(name.to_lowercase()))
            .collect();
        assert_eq!(shared, Vec::<&str>::new());
    }
}
