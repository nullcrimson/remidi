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
    links::pair_slug,
    pair::{default_mapping, Merge},
    rows::PairRow,
    *,
};
use crate::fixtures::site;

fn hub_engines() -> usize {
    Catalog::builtin().hubs().len()
}

fn other_engines() -> usize {
    site().engines.len() - hub_engines()
}

fn engine(id: &str) -> &'static EnginePage {
    site().engines.iter().find(|p| p.engine.id == id).unwrap()
}

#[test]
fn one_page_per_engine_except_excluded() {
    let maps = Catalog::builtin();
    let s = site();
    assert_eq!(s.engines.len(), maps.ids().count() - EXCLUDED_IDS.len());
}

#[test]
fn no_excluded_engine_gets_a_page() {
    let s = site();
    assert!(s
        .engines
        .iter()
        .all(|p| !EXCLUDED_IDS.contains(&p.engine.id.as_str())));
}

#[test]
fn engine_page_slugs_are_distinct() {
    let s = site();
    let slugs: HashSet<_> = s.engines.iter().map(|p| p.engine.slug.clone()).collect();
    assert_eq!(slugs.len(), s.engines.len());
}

#[test]
fn engine_page_slugs_have_no_underscore() {
    let s = site();
    let slugs: HashSet<_> = s.engines.iter().map(|p| p.engine.slug.clone()).collect();
    assert!(slugs.iter().all(|s| !s.contains('_')));
}

#[test]
fn every_engine_has_a_drum_map_file_per_daw() {
    let s = site();
    assert_eq!(s.drum_map_files.len(), s.engines.len() * Daw::ALL.len());
    let written: HashSet<String> = s
        .drum_map_files
        .iter()
        .map(|(p, _)| p.to_string())
        .collect();
    for p in &s.engines {
        for d in p.engine.drum_maps() {
            assert!(
                written.contains(&d.file.href.to_string()),
                "{}",
                d.file.href
            );
        }
    }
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
fn text_drum_map_files_are_their_text() {
    let maps = Catalog::builtin();
    let invasion = maps.get("ggd_invasion").unwrap();
    for daw in [Daw::Reaper, Daw::Cubase, Daw::StudioOne] {
        assert_eq!(
            drum_map_file("ggd_invasion", daw),
            daw.drum_map(invasion).as_bytes(),
            "{}",
            daw.key()
        );
    }
}

#[test]
fn every_pair_page_has_its_rack_file() {
    let s = site();
    let written: HashSet<String> = s.rack_files.iter().map(|(p, _)| p.to_string()).collect();
    assert_eq!(s.rack_files.len(), s.pairs.len());
    for p in &s.pairs {
        assert!(written.contains(&p.rack.href.to_string()), "{}", p.slug());
    }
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
fn every_popular_conversion_links_its_pair_page() {
    let s = site();
    let slugs: HashSet<String> = s.pairs.iter().map(PairPage::slug).collect();
    assert_eq!(s.popular.len(), POPULAR.len());
    assert!(s
        .popular
        .iter()
        .all(|p| slugs.contains(p.link.slug.as_str())));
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
fn popular_conversions_keep_their_listed_order() {
    let first = &site().popular[0].link;
    let (src, tgt) = POPULAR[0];
    assert_eq!(first.slug, pair_slug(src, tgt));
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
fn pairs_join_the_hub_engines_and_every_other_engine_to_each_target() {
    assert_eq!(
        site().pairs.len(),
        hub_engines() * (hub_engines() - 1) + other_engines() * TARGETS.len()
    );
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
fn no_pair_converts_an_engine_to_itself() {
    let s = site();
    assert!(s.pairs.iter().all(|p| p.src.id != p.tgt.id));
}

#[test]
fn pair_slugs_are_distinct() {
    let s = site();
    let slugs: HashSet<_> = s.pairs.iter().map(PairPage::slug).collect();
    assert_eq!(slugs.len(), s.pairs.len());
}

#[test]
fn a_pair_names_its_source_engine_by_display_name() {
    let s = site();
    assert_eq!(
        s.pairs
            .iter()
            .find(|p| p.slug() == "ggd-invasion-to-ezdrummer")
            .map(|p| p.src.name.as_str()),
        Some("GetGood Drums Invasion")
    );
}

#[test]
fn hub_engine_pages_link_seven_pairs_from_the_engine() {
    let s = site();
    let ezd = s
        .engines
        .iter()
        .find(|p| p.engine.id == "ezdrummer")
        .unwrap();
    assert_eq!(ezd.pairs_from.len(), 7);
    assert!(ezd.pairs_from.iter().all(|l| l.src_name == "EZdrummer 3"));
}

#[test]
fn a_target_engine_page_links_a_pair_to_it_from_every_other_engine() {
    let ezd = engine("ezdrummer");
    assert_eq!(ezd.pairs_to.len(), hub_engines() - 1 + other_engines());
    assert!(ezd.pairs_to.iter().all(|l| l.tgt_name == "EZdrummer 3"));
}

#[test]
fn a_target_engine_page_lists_the_hub_sources_first() {
    let names: Vec<&str> = engine("ezdrummer").pairs_to[..hub_engines() - 1]
        .iter()
        .map(|l| l.src_name.as_str())
        .collect();
    assert!(names.contains(&"General MIDI") && names.contains(&"Guitar Pro"));
}

#[test]
fn a_hub_engine_that_is_no_target_links_seven_pairs_to_it() {
    assert_eq!(engine("addictive_drums2").pairs_to.len(), 7);
}

#[test]
fn other_engine_pages_link_a_pair_to_each_target() {
    let hertz = engine("hertz");
    let targets: Vec<String> = hertz
        .pairs_from
        .iter()
        .map(|l| l.slug.rsplit("-to-").next().unwrap().replace('-', "_"))
        .collect();
    assert_eq!(targets, TARGETS);
    assert!(hertz
        .pairs_from
        .iter()
        .all(|l| l.src_name == hertz.engine.name));
}

#[test]
fn other_engine_pages_link_no_pair_to_them() {
    assert!(engine("hertz").pairs_to.is_empty());
}

#[test]
fn a_reverse_link_names_a_pair_page_that_exists() {
    let s = site();
    let slugs: HashSet<String> = s.pairs.iter().map(PairPage::slug).collect();
    for p in &s.pairs {
        if let Some(reverse) = &p.reverse {
            assert!(slugs.contains(reverse.slug.as_str()), "{}", p.slug());
        }
    }
}

#[test]
fn only_a_pair_whose_other_direction_has_a_page_links_a_reverse_page() {
    let s = site();
    let slugs: HashSet<String> = s.pairs.iter().map(PairPage::slug).collect();
    for p in &s.pairs {
        let other_way = pair_slug(&p.tgt.id, &p.src.id);
        assert_eq!(
            p.reverse.is_some(),
            slugs.contains(other_way.as_str()),
            "{}",
            p.slug()
        );
    }
}

fn pair(slug: &str) -> &'static PairPage {
    site().pairs.iter().find(|p| p.slug() == slug).unwrap()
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
        assert_eq!(families, order, "{}", p.slug());
    }
}

#[test]
fn pair_groups_are_never_empty() {
    for p in &site().pairs {
        assert!(p.groups.iter().all(|g| !g.rows.is_empty()), "{}", p.slug());
    }
}

#[test]
fn pair_rows_ascend_by_note_within_a_group() {
    for p in &site().pairs {
        for g in &p.groups {
            assert!(
                g.rows.is_sorted_by_key(|r| r.source.note),
                "{}: {}",
                p.slug(),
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
                p.slug(),
                row.source.entry.canon()
            );
            assert_eq!(holding[0].target.note, note, "{}", p.slug());
        }
        let approximated: HashSet<Canon> = rows(p)
            .filter(|r| matches!(r.outcome, Outcome::Fallback(_)))
            .map(|r| r.source.entry.canon())
            .collect();
        let merged: usize = p.changes.merges.iter().map(|m| m.sources.len()).sum();
        assert_eq!(merged, approximated.len(), "{}", p.slug());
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
            p.slug()
        );
    }
}

#[test]
fn ggd_invasion_to_ezdrummer_merges_both_chinas_and_the_stack_into_crash_1() {
    let busiest = &pair("ggd-invasion-to-ezdrummer").changes.merges[0];
    assert_eq!(busiest.target.entry.label(), "Crash 1");
    assert_eq!(busiest.sources.len(), 3, "{:?}", busiest.sources);
}

#[test]
fn dropped_lists_every_dropped_row() {
    for p in &site().pairs {
        let dropped: BTreeSet<Canon> = rows(p)
            .filter(|r| matches!(r.outcome, Outcome::Dropped { .. }))
            .map(|r| r.source.entry.canon())
            .collect();
        assert_eq!(p.changes.dropped, dropped, "{}", p.slug());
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
fn a_group_anchor_is_its_family_in_lower_case() {
    let group = FamilyGroup::<()> {
        family: Family::HiHat,
        rows: vec![],
    };
    assert_eq!(group.anchor(), "g-hi-hat");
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

fn role_of(page: &EnginePage, note: u8) -> NoteRole {
    page.groups
        .iter()
        .flat_map(|g| &g.rows)
        .find(|r| r.cell.note.get() == note)
        .map(|r| r.role)
        .unwrap()
}

#[test]
fn ezdrummer_marks_note_36_main_and_35_extra() {
    let ezd = engine("ezdrummer");
    assert_eq!(role_of(ezd, 36), NoteRole::Main);
    assert_eq!(role_of(ezd, 35), NoteRole::Extra);
}

#[test]
fn ezdrummer_says_it_has_extra_notes() {
    assert!(engine("ezdrummer").has_extra());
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
fn index_matrix_has_eight_columns() {
    let s = site();
    assert_eq!(s.index.columns.len(), 8);
}

#[test]
fn index_matrix_has_eight_rows() {
    let s = site();
    assert_eq!(s.index.matrix.len(), 8);
}

#[test]
fn index_matrix_rows_have_eight_cells() {
    let s = site();
    for row in s.index.matrix.iter() {
        assert_eq!(row.cells.len(), 8);
    }
}

#[test]
fn index_matrix_leaves_its_diagonal_empty() {
    let s = site();
    for (i, row) in s.index.matrix.iter().enumerate() {
        assert!(row.cells[i].is_none());
    }
}

#[test]
fn index_matrix_cells_carry_their_rows_source_name() {
    let s = site();
    for row in s.index.matrix.iter() {
        for cell in row.cells.iter().flatten() {
            assert_eq!(cell.link.src_name, row.engine.name);
        }
    }
}

#[test]
fn index_matrix_links_no_pair_twice() {
    let s = site();
    let mut slugs = HashSet::new();
    for row in s.index.matrix.iter() {
        for cell in row.cells.iter().flatten() {
            assert!(slugs.insert(cell.link.slug.clone()));
        }
    }
}

#[test]
fn index_matrix_links_every_hub_pair() {
    let s = site();
    let mut slugs = HashSet::new();
    for row in s.index.matrix.iter() {
        for cell in row.cells.iter().flatten() {
            slugs.insert(cell.link.slug.clone());
        }
    }
    assert_eq!(slugs.len(), 56);
}

#[test]
fn matrix_cells_are_the_hub_pairs_summaries() {
    let s = site();
    for row in &s.index.matrix {
        for cell in row.cells.iter().flatten() {
            let page = pair(&cell.link.slug);
            assert_eq!(cell.tally, page.tally, "{}", page.slug());
            assert_eq!(cell.link.tgt_name, page.tgt.name, "{}", page.slug());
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
fn index_hubs_follow_the_order_their_files_give() {
    let catalog = Catalog::builtin();
    let orders: Vec<u8> = site()
        .index
        .hubs
        .iter()
        .map(|m| catalog.get(&m.link.id).unwrap().hub().unwrap().order())
        .collect();
    assert!(orders.windows(2).all(|w| w[0] < w[1]), "{orders:?}");
}

#[test]
fn the_index_matrix_labels_each_column_as_its_hubs_file_does() {
    let catalog = Catalog::builtin();
    let s = site();
    let columns: Vec<&str> = s
        .index
        .hubs
        .iter()
        .map(|m| catalog.get(&m.link.id).unwrap().hub().unwrap().column())
        .collect();
    assert_eq!(s.index.columns, columns);
}

#[test]
fn index_hubs_count_their_engines_notes() {
    let maps = Catalog::builtin();
    for m in &site().index.hubs {
        assert_eq!(m.notes, maps.get(&m.link.id).unwrap().source_notes().len());
    }
}

fn listed_engines(s: &Site) -> Vec<&str> {
    s.index
        .vendors
        .iter()
        .flat_map(|g| g.engines.iter())
        .chain(&s.index.more)
        .flat_map(|e| std::iter::once(&e.link).chain(e.variants.iter().map(|v| &v.link)))
        .map(|e| e.id.as_str())
        .collect()
}

#[test]
fn vendor_groups_and_more_list_every_engine() {
    let s = site();
    let listed: HashSet<&str> = listed_engines(s).into_iter().collect();
    let all: HashSet<&str> = s.index.all.iter().map(|e| e.id.as_str()).collect();
    assert_eq!(listed, all);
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
fn listed_engines_and_their_variants_cover_every_engine() {
    let ids: HashSet<&str> = site()
        .index
        .listed
        .iter()
        .flat_map(|e| std::iter::once(&e.link).chain(e.variants.iter().map(|v| &v.link)))
        .map(|l| l.id.as_str())
        .collect();
    let all: HashSet<&str> = site().index.all.iter().map(|e| e.id.as_str()).collect();
    assert_eq!(ids, all);
}

#[test]
fn ggd_invasion_lists_its_other_mappings_beside_it() {
    let invasion = site()
        .index
        .listed
        .iter()
        .find(|e| e.link.id == "ggd_invasion")
        .unwrap();
    let variants: Vec<(&str, &str)> = invasion
        .variants
        .iter()
        .map(|v| (v.link.id.as_str(), v.label.as_str()))
        .collect();
    assert_eq!(
        variants,
        [
            ("ggd_invasion_ggd", "Mapping 'GGD'"),
            ("ggd_invasion_gm", "Mapping 'GM'"),
            ("ggd_invasion_halpern", "Mapping 'Halpern'"),
        ]
    );
}

#[test]
fn vendor_groups_and_more_list_no_engine_twice() {
    let s = site();
    let listed = listed_engines(s);
    assert_eq!(listed.iter().collect::<HashSet<_>>().len(), listed.len());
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
fn toontrack_is_a_vendor_group_of_six_engines() {
    let s = site();
    let toontrack = s
        .index
        .vendors
        .iter()
        .find(|g| g.name == "Toontrack")
        .unwrap();
    assert_eq!(toontrack.engines.len(), 6);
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
                kind(&r.outcome())
                    && (r.outcome().canon().family() == Family::Percussion) == percussion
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
fn a_hub_pair_lists_six_siblings() {
    let s = site();
    let pair = s
        .pairs
        .iter()
        .find(|p| p.slug() == "ggd-invasion-to-ezdrummer")
        .unwrap();
    assert_eq!(pair.siblings.len(), 6);
}

#[test]
fn a_pair_from_another_engine_lists_the_other_targets() {
    let s = site();
    let pair = s
        .pairs
        .iter()
        .find(|p| p.slug() == "hertz-to-ezdrummer")
        .unwrap();
    assert_eq!(pair.siblings.len(), TARGETS.len() - 1);
}

#[test]
fn siblings_start_where_their_pair_starts() {
    for p in &site().pairs {
        assert!(
            p.siblings.iter().all(|l| l.src_name == p.src.name),
            "{}",
            p.slug()
        );
    }
}

#[test]
fn siblings_exclude_the_pair_itself() {
    for p in &site().pairs {
        assert!(p.siblings.iter().all(|l| l.slug != p.slug()));
    }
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
                p.slug(),
                row.source.note.get()
            );
        }
    }
}

fn written(note: Note, mapping: &Mapping) -> Option<u8> {
    let out = convert(
        &drums(&[(10, on(note.get())), (10, off(note.get()))]),
        mapping,
        ChannelScope::Auto,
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
fn general_midi_core_starts_with_kick_36_snare_38() {
    let first: Vec<u8> = engine("general_midi").core[..2]
        .iter()
        .map(|c| c.note.get())
        .collect();
    assert_eq!(first, [36, 38]);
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
