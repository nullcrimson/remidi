use askama::Template;

use crate::{
    address::{alternates, drum_map_files, sitemap_url, Alternate, LocalPath},
    model::Site,
};

/// A page as the sitemap lists it: its address in each locale that indexes it, each with every version.
struct IndexedPage {
    addresses: Vec<LocalPath>,
    versions: Vec<Alternate>,
}

#[derive(Template)]
#[template(path = "sitemap.xml")]
struct Sitemap {
    pages: Vec<IndexedPage>,
}

/// Every indexed page's address, each with `xhtml:link`s to its indexed versions.
pub fn sitemap(site: &Site) -> askama::Result<String> {
    let pages = site
        .pages()
        .iter()
        .map(|page| IndexedPage {
            addresses: page.versions().map(|(_, path)| path).collect(),
            versions: alternates(page),
        })
        .collect();
    Sitemap { pages }.render()
}

pub fn robots() -> String {
    format!(
        "User-agent: *\nAllow: /\nDisallow: {}\n\nSitemap: {}\n",
        drum_map_files(),
        sitemap_url()
    )
}

#[cfg(test)]
mod tests {
    use std::{collections::HashSet, sync::LazyLock};

    use midiremap_kit::engine::Catalog;

    use super::*;
    use crate::{
        address::{engine_href, pair_href, Page, StaticPage},
        model::{EXCLUDED_IDS, TARGETS},
        words::{Locale, SectionKey},
    };

    #[test]
    fn robots_allows_all() {
        let r = robots();
        assert!(r.contains("User-agent: *"));
        assert!(r.contains("Allow: /"));
    }

    #[test]
    fn robots_points_to_the_sitemap() {
        let r = robots();
        assert!(r.contains("Sitemap: https://drumverter.com/sitemap.xml"));
    }

    fn sitemap_xml() -> &'static str {
        static XML: LazyLock<String> = LazyLock::new(|| sitemap(crate::fixtures::site()).unwrap());
        &XML
    }

    fn locations<'a>(doc: &'a roxmltree::Document) -> Vec<&'a str> {
        doc.descendants()
            .filter(|n| n.has_tag_name("loc"))
            .filter_map(|n| n.text())
            .collect()
    }

    #[test]
    fn lists_as_many_addresses_as_there_are_pages() {
        let catalog = Catalog::builtin();
        let xml = sitemap_xml();
        let doc = roxmltree::Document::parse(xml).unwrap();
        let locs: Vec<&str> = locations(&doc);
        let engines = catalog.ids().count() - EXCLUDED_IDS.len();
        let hubs = catalog.hubs().len();
        let pairs = hubs * (hubs - 1) + (engines - hubs) * TARGETS.len();
        let reviewed = Locale::ALL.iter().filter(|l| l.reviewed()).count();
        assert_eq!(
            locs.len(),
            Locale::ALL.len() * (3 + engines + SectionKey::ALL.len()) + reviewed * pairs
        );
    }

    #[test]
    fn robots_keeps_crawlers_out_of_the_drum_map_files() {
        assert!(robots().contains("Disallow: /drum-maps/files/\n"));
    }

    #[test]
    fn lists_no_drum_map_file() {
        assert!(!sitemap_xml().contains("/drum-maps/files/"));
    }

    #[test]
    fn lists_no_page_twice() {
        let xml = sitemap_xml();
        let doc = roxmltree::Document::parse(xml).unwrap();
        let locs: Vec<&str> = locations(&doc);
        assert_eq!(locs.iter().collect::<HashSet<_>>().len(), locs.len());
    }

    #[test]
    fn lists_every_page_on_the_canonical_origin() {
        let xml = sitemap_xml();
        let doc = roxmltree::Document::parse(xml).unwrap();
        let locs: Vec<&str> = locations(&doc);
        assert!(locs
            .iter()
            .all(|l| l.starts_with("https://drumverter.com/")));
    }

    fn urls(xml: &str) -> Vec<(String, Vec<(String, String)>)> {
        let doc = roxmltree::Document::parse(xml).unwrap();
        doc.descendants()
            .filter(|n| n.has_tag_name("url"))
            .map(|u| {
                let loc = u
                    .children()
                    .find(|c| c.has_tag_name("loc"))
                    .and_then(|c| c.text())
                    .unwrap()
                    .to_owned();
                let links = u
                    .children()
                    .filter(|c| c.has_tag_name(("http://www.w3.org/1999/xhtml", "link")))
                    .map(|c| {
                        (
                            c.attribute("hreflang").unwrap().to_owned(),
                            c.attribute("href").unwrap().to_owned(),
                        )
                    })
                    .collect();
                (loc, links)
            })
            .collect()
    }

    fn all_urls() -> Vec<(String, Vec<(String, String)>)> {
        urls(sitemap_xml())
    }

    #[test]
    fn leaves_out_the_thanks_page() {
        assert!(all_urls().iter().all(|(url, _)| !url.contains("/thanks/")));
    }

    #[test]
    fn lists_no_pair_page_of_an_unreviewed_locale() {
        let pair = Page::from(StaticPage::Pair(pair_href("addictive-drums2-to-ezdrummer")));
        for &l in Locale::ALL.iter().filter(|l| !l.reviewed()) {
            let url = pair.in_locale(l).url();
            assert!(all_urls().iter().all(|(loc, _)| *loc != url), "{url}");
        }
    }

    #[test]
    fn lists_each_page_in_every_locale_that_indexes_it_with_its_alternates() {
        let pair = StaticPage::Pair(pair_href("addictive-drums2-to-ezdrummer"));
        let engine = StaticPage::Engine(engine_href("ezdrummer"));
        let all = all_urls();
        for page in [
            Page::Converter,
            engine.into(),
            pair.into(),
            StaticPage::DrumMaps.into(),
            StaticPage::Section(SectionKey::Faq).into(),
        ] {
            let versions: Vec<(String, String)> = alternates(&page)
                .iter()
                .map(|a| (a.tag.to_owned(), a.url()))
                .collect();
            for (_, path) in page.versions() {
                let listed = all.iter().find(|(loc, _)| *loc == path.url());
                assert_eq!(listed.map(|(_, v)| v), Some(&versions), "{path}");
            }
        }
    }
}
