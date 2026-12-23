use std::{
    cmp::Reverse,
    collections::{BTreeSet, HashMap, HashSet},
    io::Read,
};

use flate2::read::GzDecoder;
use midiremap_convert::{convert, ChannelScope, Conversion};
use midiremap_daw::rack_file;
use midiremap_kit::canon::{Canon, Family};
use midiremap_mapping::{Mapping, MissingDrums, Outcome, Overrides};
use midiremap_note::Note;
use midiremap_testkit::{drums, engine_json, hit_keys, off, on};

use super::{
    links::{pair_slug, PairLink},
    pair::{default_mapping, Merge},
    rows::PairRow,
    *,
};
use crate::fixtures::site;

#[test]
fn engine_page_slugs_are_distinct() {
    let s = site();
    let slugs: HashSet<_> = s.engines.iter().map(|p| p.engine.slug.clone()).collect();
    assert_eq!(slugs.len(), s.engines.len());
}

fn drum_map_file(engine: &str, daw: Daw) -> &'static [u8] {
    let href = drum_map_href(&slug(engine), daw);
    site()
        .drum_map_files
        .iter()
        .find(|(p, _)| *p == href)
        .map(|(_, file)| file.as_slice())
        .unwrap()
}

#[test]
fn an_ableton_drum_map_file_is_the_gzipped_names_rack() {
    let mut xml = String::new();
    GzDecoder::new(drum_map_file("ggd_invasion", Daw::AbletonLive))
        .read_to_string(&mut xml)
        .unwrap();
    let maps = Catalog::builtin();
    assert_eq!(
        xml,
        Daw::AbletonLive.drum_map(maps.get("ggd_invasion").unwrap())
    );
}

#[test]
fn a_pair_rack_is_the_default_rack_file_gzipped() {
    let page = pair("ggd-invasion-to-ezdrummer");
    let (_, bytes) = site()
        .rack_files
        .iter()
        .find(|(p, _)| *p == page.rack.href)
        .unwrap();
    let mut xml = String::new();
    GzDecoder::new(bytes.as_slice())
        .read_to_string(&mut xml)
        .unwrap();
    let maps = Catalog::builtin();
    let expected = rack_file(
        &default_mapping(
            maps.get("ggd_invasion").unwrap(),
            maps.get("ezdrummer").unwrap(),
        ),
        None,
    );
    assert_eq!(
        (xml, page.rack.file_name.as_str()),
        (expected.xml, expected.file_name.as_str())
    );
}

#[test]
fn the_site_writes_every_drum_map_and_rack_file_once() {
    let s = site();
    let paths: HashSet<String> = s.files().map(|(p, _)| p.to_string()).collect();
    assert_eq!(
        s.files().count(),
        s.drum_map_files.len() + s.rack_files.len()
    );
    assert_eq!(paths.len(), s.files().count());
}

#[test]
fn popular_conversions_link_the_recorded_addresses() {
    let recorded: Vec<String> =
        serde_json::from_str(include_str!("../../tests/golden/popular-links.json")).unwrap();
    let hrefs: Vec<String> = site()
        .popular
        .iter()
        .map(|p| p.link.href().to_string())
        .collect();
    assert_eq!(hrefs, recorded);
}

#[test]
fn a_popular_conversion_without_a_pair_page_is_an_error() {
    let s = site();
    assert!(matches!(
        summaries(&s.pairs, &[("ugritone", "bfd3")]),
        Err(BuildError::NoPairPage(_))
    ));
}

#[test]
fn every_target_is_a_hub_engine() {
    let catalog = Catalog::builtin();
    let hubs = catalog.hubs();
    assert!(TARGETS
        .iter()
        .all(|t| hubs.iter().any(|(engine, _)| engine.id() == *t)));
}

#[test]
fn pair_slugs_are_distinct() {
    let s = site();
    let slugs: HashSet<_> = s.pairs.iter().map(|p| p.link.slug.clone()).collect();
    assert_eq!(slugs.len(), s.pairs.len());
}

/// The slugs of the pairs `wanted` admits, the pages there are.
fn pairs_where(wanted: impl Fn(&PairPage) -> bool) -> BTreeSet<String> {
    let pairs = site().pairs.iter();
    pairs
        .filter(|p| wanted(p))
        .map(|p| p.link.slug.clone())
        .collect()
}

fn slugs(links: &[PairLink]) -> BTreeSet<String> {
    let slugs: BTreeSet<String> = links.iter().map(|l| l.slug.to_string()).collect();
    assert_eq!(slugs.len(), links.len(), "{slugs:?} are listed twice");
    slugs
}

#[test]
fn every_engine_page_lists_exactly_the_pairs_from_and_to_its_engine() {
    for page in &site().engines {
        let id = &page.engine.id;
        assert_eq!(
            slugs(&page.pairs_from),
            pairs_where(|p| p.src.id == *id),
            "{id}"
        );
        assert_eq!(
            slugs(&page.pairs_to),
            pairs_where(|p| p.tgt.id == *id),
            "{id}"
        );
    }
}

#[test]
fn every_engine_page_offers_four_conversions_that_have_a_page() {
    for page in &site().engines {
        let offered = slugs(&page.offered);
        assert_eq!(offered.len(), 4, "{}", page.engine.id);
        assert!(
            offered.is_subset(&slugs(&page.pairs_from)),
            "{}: {offered:?}",
            page.engine.id
        );
    }
}

#[test]
fn every_pair_page_lists_the_other_pairs_from_its_source() {
    for page in &site().pairs {
        let others = pairs_where(|p| p.src.id == page.src.id && p.link.slug != page.link.slug);
        assert_eq!(slugs(&page.siblings), others, "{}", page.link.slug);
    }
}

#[test]
fn only_a_pair_whose_other_direction_has_a_page_links_a_reverse_page() {
    let s = site();
    let slugs: HashSet<String> = s.pairs.iter().map(|p| p.link.slug.clone()).collect();
    for p in &s.pairs {
        let other_way = pair_slug(&p.tgt.id, &p.src.id);
        assert_eq!(
            p.reverse.is_some(),
            slugs.contains(other_way.as_str()),
            "{}",
            p.link.slug
        );
    }
}

fn pair(slug: &str) -> &'static PairPage {
    site().pairs.iter().find(|p| p.link.slug == slug).unwrap()
}

fn rows(p: &PairPage) -> impl Iterator<Item = &PairRow> {
    p.groups.iter().flat_map(|g| &g.rows)
}

#[test]
fn pair_groups_follow_family_order() {
    for p in &site().pairs {
        let families: Vec<Family> = p.groups.iter().map(|g| g.family).collect();
        let order: Vec<Family> = Family::ALL
            .iter()
            .copied()
            .filter(|f| families.contains(f))
            .collect();
        assert_eq!(families, order, "{}", p.link.slug);
    }
}

#[test]
fn pair_groups_are_never_empty() {
    for p in &site().pairs {
        assert!(
            p.groups.iter().all(|g| !g.rows.is_empty()),
            "{}",
            p.link.slug
        );
    }
}

#[test]
fn pair_rows_ascend_by_note_within_a_group() {
    for p in &site().pairs {
        for g in &p.groups {
            assert!(
                g.rows.is_sorted_by_key(|r| r.source.note),
                "{}: {}",
                p.link.slug,
                g.family
            );
        }
    }
}

#[test]
fn merges_cover_every_approximated_row_once() {
    for p in &site().pairs {
        for row in rows(p) {
            let Outcome::Fallback(s) = row.outcome else {
                continue;
            };
            let note = s.note();
            let holding: Vec<&Merge> = p
                .changes
                .merges
                .iter()
                .filter(|m| m.sources.contains(&row.source.entry.canon()))
                .collect();
            assert_eq!(
                holding.len(),
                1,
                "{}: {}",
                p.link.slug,
                row.source.entry.canon()
            );
            assert_eq!(holding[0].target.note, note, "{}", p.link.slug);
        }
        let approximated: HashSet<Canon> = rows(p)
            .filter(|r| matches!(r.outcome, Outcome::Fallback(_)))
            .map(|r| r.source.entry.canon())
            .collect();
        let merged: usize = p.changes.merges.iter().map(|m| m.sources.len()).sum();
        assert_eq!(merged, approximated.len(), "{}", p.link.slug);
    }
}

#[test]
fn merges_put_the_busiest_target_first() {
    for p in &site().pairs {
        assert!(
            p.changes
                .merges
                .is_sorted_by_key(|m| (Reverse(m.sources.len()), m.target.note)),
            "{}",
            p.link.slug
        );
    }
}

#[test]
fn dropped_lists_every_dropped_row() {
    for p in &site().pairs {
        let dropped: BTreeSet<Canon> = rows(p)
            .filter(|r| matches!(r.outcome, Outcome::Dropped { .. }))
            .map(|r| r.source.entry.canon())
            .collect();
        assert_eq!(p.changes.dropped, dropped, "{}", p.link.slug);
    }
}

#[test]
fn engine_rows_are_grouped_by_family_in_app_order() {
    for p in &site().engines {
        let families: Vec<Family> = p.groups.iter().map(|g| g.family).collect();
        let order: Vec<Family> = Family::ALL
            .iter()
            .copied()
            .filter(|f| families.contains(f))
            .collect();
        assert_eq!(families, order, "{}", p.engine.id);
    }
}

#[test]
fn engine_rows_mark_exactly_one_main_note_per_drum() {
    let maps = Catalog::builtin();
    for p in &site().engines {
        let map = maps.get(&p.engine.id).unwrap();
        let mut mains: HashMap<Canon, usize> = HashMap::new();
        for r in p.groups.iter().flat_map(|g| &g.rows) {
            let canon = map.decode(r.cell.note).unwrap();
            *mains.entry(canon).or_default() += usize::from(r.role == NoteRole::Main);
        }
        assert!(mains.values().all(|&n| n == 1), "{}", p.engine.id);
    }
}

#[test]
fn engine_page_groups_are_never_empty() {
    for p in &site().engines {
        assert!(p.groups.iter().all(|g| !g.rows.is_empty()));
    }
}

#[test]
fn engine_page_rows_cover_every_source_note() {
    let maps = Catalog::builtin();
    for p in &site().engines {
        let total: usize = p.groups.iter().map(|g| g.rows.len()).sum();
        let map = maps.get(&p.engine.id).unwrap();
        assert_eq!(total, map.source_notes().len(), "{}", p.engine.id);
    }
}

#[test]
fn matrix_cells_are_the_hub_pairs_summaries() {
    let s = site();
    for row in &s.index.matrix {
        for cell in row.cells.iter().flatten() {
            let page = pair(&cell.link.slug);
            assert_eq!(cell.tally, page.tally, "{}", page.link.slug);
            assert_eq!(cell.link.tgt_name, page.tgt.name, "{}", page.link.slug);
        }
    }
}

fn kit(exact: usize, approximated: usize, dropped: usize) -> Tally {
    Tally {
        kit: Counts {
            exact,
            approximated,
            dropped,
        },
        percussion: Counts::default(),
    }
}

#[test]
fn a_pair_without_kit_notes_loses_none() {
    assert_eq!(kit(0, 0, 0).kit_played_percent(), 100);
}

#[test]
fn kit_played_percent_counts_approximated_notes_as_played() {
    assert_eq!(kit(1, 2, 1).kit_played_percent(), 75);
}

#[test]
fn kit_played_percent_rounds_to_the_nearest_whole_percent() {
    assert_eq!(
        (
            kit(1, 0, 2).kit_played_percent(),
            kit(2, 0, 1).kit_played_percent()
        ),
        (33, 67)
    );
}

#[test]
fn kit_played_percent_rounds_a_half_up() {
    assert_eq!(kit(1, 0, 199).kit_played_percent(), 1);
}

#[test]
fn kit_played_percent_leaves_percussion_out() {
    let tally = Tally {
        percussion: Counts {
            exact: 0,
            approximated: 0,
            dropped: 9,
        },
        ..kit(3, 1, 0)
    };
    assert_eq!(tally.kit_played_percent(), 100);
}

#[test]
fn listed_engines_nest_every_variant_under_its_base() {
    let maps = Catalog::builtin();
    for e in &site().index.listed {
        let map = maps.get(&e.link.id).unwrap();
        assert!(maps.base_of(map).is_none(), "{}", e.link.id);
        for v in &e.variants {
            let variant = maps.get(&v.link.id).unwrap();
            assert_eq!(maps.base_of(variant).map(EngineMap::id), Some(map.id()));
        }
    }
}

#[test]
fn listed_variants_carry_their_mapping_labels() {
    let maps = Catalog::builtin();
    for v in site().index.listed.iter().flat_map(|e| &e.variants) {
        let variant = maps.get(&v.link.id).unwrap();
        let base = maps.base_of(variant).unwrap();
        let label = maps
            .variants(base)
            .find(|(_, m)| m.id() == variant.id())
            .map(|(label, _)| label);
        assert_eq!(Some(v.label.as_str()), label);
    }
}

#[test]
fn every_vendor_group_has_two_or_more_engines() {
    assert!(site().index.vendors.iter().all(|g| g.engines.len() >= 2));
}

#[test]
fn more_holds_no_engine_of_a_grouped_vendor() {
    let s = site();
    assert!(s
        .index
        .more
        .iter()
        .all(|e| e.link.vendor.as_ref().is_none_or(|v| s
            .index
            .vendors
            .iter()
            .all(|g| &g.name != v))));
}

#[test]
fn vendor_groups_are_sorted_by_vendor_name() {
    let vendors: Vec<String> = site()
        .index
        .vendors
        .iter()
        .map(|g| g.name.to_lowercase())
        .collect();
    let mut sorted = vendors.clone();
    sorted.sort();
    assert_eq!(vendors, sorted);
}

#[test]
fn a_tally_counts_each_outcome_in_its_own_field() {
    let catalog = Catalog::builtin();
    let (src, tgt) = (
        catalog.get("guitar_pro").unwrap(),
        catalog.get("superior_drummer3").unwrap(),
    );
    let mapping = Mapping::new(src, tgt, &Overrides::default(), MissingDrums::Drop);
    let played: Vec<PairRow> = mapping
        .played()
        .map(|(note, outcome)| PairRow::new(note, outcome))
        .collect();
    let first = |kind: fn(&Outcome) -> bool, percussion: bool| {
        played
            .iter()
            .find(|r| {
                kind(&r.outcome) && (r.outcome.canon().family() == Family::Percussion) == percussion
            })
            .expect("the pair has each kind of outcome")
    };
    let rows = [
        first(|o| matches!(o, Outcome::Direct(_)), false),
        first(|o| matches!(o, Outcome::Fallback(_)), false),
        first(|o| matches!(o, Outcome::Dropped { .. }), true),
        first(|o| matches!(o, Outcome::Dropped { .. }), true),
    ];
    assert_eq!(
        Tally::of(rows),
        Tally {
            kit: Counts {
                exact: 1,
                approximated: 1,
                dropped: 0
            },
            percussion: Counts {
                exact: 0,
                approximated: 0,
                dropped: 2
            },
        }
    );
}

#[test]
fn a_tallys_total_is_the_sum_of_its_counts() {
    let tally = Tally {
        percussion: Counts {
            exact: 8,
            approximated: 16,
            dropped: 32,
        },
        ..kit(1, 2, 4)
    };
    assert_eq!(tally.total(), 63);
}

#[test]
fn pair_rows_agree_with_the_converter() {
    let maps = Catalog::builtin();
    let by_id: HashMap<&str, &EngineMap> = maps.engines().map(|m| (m.id(), m)).collect();
    for p in &site().pairs {
        let (src, tgt) = (by_id[p.src.id.as_str()], by_id[p.tgt.id.as_str()]);
        let mapping = default_mapping(src, tgt);
        for row in rows(p) {
            assert_eq!(
                written(row.source.note, &mapping),
                row.target().map(|t| t.note.get()),
                "{} note {}",
                p.link.slug,
                row.source.note.get()
            );
        }
    }
}

fn written(note: Note, mapping: &Mapping) -> Option<u8> {
    let out = convert(
        &drums(&[(10, on(note.get())), (10, off(note.get()))]),
        mapping,
        &ChannelScope::Auto.into(),
    )
    .unwrap();
    let Conversion::Done(out) = out else {
        panic!("a drum-channel file converts")
    };
    hit_keys(&out.bytes).first().copied()
}

#[test]
fn core_notes_agree_with_the_converter() {
    let maps = Catalog::builtin();
    let kit = EngineMap::core_kit();
    for p in &site().engines {
        let map = maps.get(&p.engine.id).unwrap();
        let mapping = default_mapping(kit, map);
        let shown: HashSet<u8> = p.core.iter().map(|c| c.note.get()).collect();
        for canon in Canon::CORE_KIT {
            let resolved = mapping.resolve_canon(canon);
            let Some(note) = resolved.note().filter(|_| !resolved.moves_to_other_drum()) else {
                continue;
            };
            let hit = kit.encode(canon).unwrap();
            assert_eq!(
                written(hit, &mapping),
                Some(note.get()),
                "{}: {canon}",
                p.engine.id
            );
            assert!(shown.contains(&note.get()), "{}: {canon}", p.engine.id);
        }
    }
}

#[test]
fn core_notes_show_the_engines_normal_open_hat_not_its_least_open_one() {
    let core = |id: &str| -> Vec<u8> {
        let p = site().engines.iter().find(|p| p.engine.id == id).unwrap();
        p.core.iter().map(|c| c.note.get()).collect()
    };
    assert!(core("ezdrummer").contains(&25) && !core("ezdrummer").contains(&24));
    assert!(core("mt_power").contains(&46) && !core("mt_power").contains(&44));
}

#[test]
fn core_notes_show_every_tom_the_core_toms_spread_onto() {
    let p = site()
        .engines
        .iter()
        .find(|p| p.engine.id == "bogren_krimh")
        .unwrap();
    let notes: BTreeSet<u8> = p.core.iter().map(|c| c.note.get()).collect();
    assert!(
        [33, 34, 35, 36, 37].iter().all(|n| notes.contains(n)),
        "{notes:?}"
    );
}

#[test]
fn core_notes_show_the_first_crashes_an_engine_without_crash_1_has() {
    let crash_hits: Vec<Canon> = Canon::all()
        .iter()
        .copied()
        .filter(|c| c.to_string().starts_with("crash.") && c.to_string().ends_with(".hit"))
        .collect();
    let crash_1 = crash_hits[0];
    let wrong: Vec<String> = site()
        .engines
        .iter()
        .filter_map(|p| {
            let map = Catalog::shared().get(&p.engine.id).unwrap();
            let played: Vec<Canon> = crash_hits
                .iter()
                .copied()
                .filter(|&c| map.encode(c).is_some())
                .collect();
            (map.encode(crash_1).is_none() && !played.is_empty()).then_some((p, played))
        })
        .filter_map(|(p, played)| {
            let shown: Vec<Canon> = p
                .core
                .iter()
                .map(|c| c.entry.canon())
                .filter(|c| crash_hits.contains(c))
                .collect();
            let want = &played[..played.len().min(2)];
            (shown != want).then(|| format!("{}: {shown:?}, want {want:?}", p.engine.id))
        })
        .collect();
    assert_eq!(wrong, Vec::<String>::new());
}

#[test]
fn core_notes_show_no_note_twice() {
    for p in &site().engines {
        let notes: HashSet<Note> = p.core.iter().map(|c| c.note).collect();
        assert_eq!(notes.len(), p.core.len(), "{}", p.engine.id);
    }
}

#[test]
fn engines_with_equal_names_sort_by_id() {
    let map = |id: &str| {
        let mut json = engine_json(id, &[(36, "kick.main")]);
        json["name"] = "Same".into();
        EngineMap::from_json(&json.to_string()).unwrap()
    };
    let (b, a) = (map("b"), map("a"));
    let mut maps = vec![&b, &a];
    sort_by_name(&mut maps);
    assert_eq!(maps.iter().map(|m| m.id()).collect::<Vec<_>>(), ["a", "b"]);
}

#[test]
fn a_missing_target_is_an_error() {
    let empty = Catalog::from_maps([]).unwrap();
    assert!(matches!(Site::build(&empty), Err(BuildError::UnknownEngine(id)) if id == TARGETS[0]));
}
