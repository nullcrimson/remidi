use std::{borrow::Cow, fmt};

use midiremap_daw::{Daw, SITE_DOMAIN};

use crate::words::{Docs, Locale, Plain, SectionKey};

include!(concat!(env!("OUT_DIR"), "/routes.rs"));

/// Where Stripe sends a visitor back after a tip.
pub const THANKS: SitePath = SitePath::fixed("/thanks/");

const OG_IMAGE: SitePath = SitePath::fixed("/og-image.png");

pub const SITEMAP: SitePath = SitePath::fixed("/sitemap.xml");

const LOGO: SitePath = SitePath::fixed("/icon-512.png");

/// A page's address as the site defines it, before any locale prefix: `/engines/`.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct SitePath(Cow<'static, str>);

impl SitePath {
    /// A route known at compile time.
    pub const fn fixed(path: &'static str) -> Self {
        Self(Cow::Borrowed(path))
    }

    pub fn new(path: impl Into<String>) -> Self {
        Self(Cow::Owned(path.into()))
    }

    /// The page's address in `locale`: the locale's prefix and this path.
    pub fn in_locale(&self, locale: Locale) -> LocalPath {
        let prefix = match locale.prefix() {
            "" => String::new(),
            p => format!("/{p}"),
        };
        LocalPath(format!("{prefix}{}", self.0))
    }

    /// The file a download at this address is served from, relative to the site root.
    pub fn download(&self) -> &str {
        self.0.trim_start_matches('/')
    }

    /// The full URL of the page's English address: `https://drumverter.com/engines/`.
    pub fn english_url(&self) -> String {
        self.in_locale(Locale::En).url()
    }
}

impl fmt::Display for SitePath {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

/// A page's address in one locale: `/pl/engines/`.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct LocalPath(String);

impl LocalPath {
    /// The full URL search engines and social cards see.
    pub fn url(&self) -> String {
        format!("https://{SITE_DOMAIN}{}", self.0)
    }

    /// The file the address is served from, relative to the site root.
    pub fn file(&self) -> String {
        format!("{}index.html", self.0.trim_start_matches('/'))
    }
}

impl fmt::Display for LocalPath {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

/// The full URL of the social card image.
pub fn og_image_url() -> String {
    OG_IMAGE.english_url()
}

/// The full URL of the logo search engines show for the site.
pub fn logo_url() -> String {
    LOGO.english_url()
}

/// The full URL of the sitemap.
pub fn sitemap_url() -> String {
    SITEMAP.english_url()
}

/// A note-map engine page's address.
pub fn engine_href(slug: &str) -> SitePath {
    SitePath::new(format!("{NOTE_MAPS}{slug}/"))
}

/// The folder of the files the site serves for download: one copy every locale links.
pub fn drum_map_files() -> SitePath {
    SitePath::new(format!("{DRUM_MAPS}files/"))
}

/// A drum map file's address.
pub fn drum_map_href(slug: &str, daw: Daw) -> SitePath {
    SitePath::new(format!("{}{slug}.{}", drum_map_files(), daw.extension()))
}

/// An engine's printable note map's address.
pub fn note_map_href(slug: &str) -> SitePath {
    SitePath::new(format!("{}{slug}-note-map.pdf", drum_map_files()))
}

/// The address of a pair's Ableton rack with the converter's defaults.
pub fn rack_href(pair_slug: &str) -> SitePath {
    SitePath::new(format!(
        "{}racks/{pair_slug}.{}",
        drum_map_files(),
        Daw::AbletonLive.extension()
    ))
}

/// A conversion pair page's address.
pub fn pair_href(slug: &str) -> SitePath {
    SitePath::new(format!("/convert/{slug}/"))
}

fn section_path(key: SectionKey) -> SitePath {
    SitePath::new(format!("/{}/", key.slug()))
}

/// The converter's address in `locale`.
pub fn home(locale: Locale) -> LocalPath {
    CONVERTER.in_locale(locale)
}

/// Where a nav or footer link goes from a `locale` page: a section the locale lacks
/// links to the English page.
pub fn href(target: NavTarget, locale: Locale, docs: &Docs) -> LocalPath {
    match target {
        NavTarget::Converter => home(locale),
        NavTarget::NoteMaps => NOTE_MAPS.in_locale(locale),
        NavTarget::DrumMaps => DRUM_MAPS.in_locale(locale),
        NavTarget::Section(k) if docs.has(locale, k) => section_path(k).in_locale(locale),
        NavTarget::Section(k) => section_path(k).in_locale(Locale::En),
    }
}

/// The label a nav or footer link shows.
pub fn label(target: NavTarget) -> Plain {
    match target {
        NavTarget::Converter => Plain::NavConverter,
        NavTarget::NoteMaps => Plain::NavNoteMaps,
        NavTarget::DrumMaps => Plain::NavDrumMaps,
        NavTarget::Section(k) => k.label(),
    }
}

/// A page, as the language menu and `hreflang` see it.
pub enum Page {
    Converter,
    Static(StaticPage),
}

/// A generated page, an engine's and a pair's by its English path.
pub enum StaticPage {
    NoteMaps,
    DrumMaps,
    Engine(SitePath),
    /// Every locale has it, but search engines index it only in reviewed locales.
    Pair(SitePath),
    /// A document section, which a locale may lack.
    Section(SectionKey),
    /// Indexed in no locale.
    Thanks,
}

impl From<StaticPage> for Page {
    fn from(page: StaticPage) -> Self {
        Self::Static(page)
    }
}

impl Page {
    /// The page's address in `locale`, or `None` when the locale has no version of it.
    pub fn in_locale(&self, locale: Locale, docs: &Docs) -> Option<LocalPath> {
        Some(match self {
            Page::Converter => home(locale),
            Page::Static(page) => match page {
                StaticPage::NoteMaps => NOTE_MAPS.in_locale(locale),
                StaticPage::DrumMaps => DRUM_MAPS.in_locale(locale),
                StaticPage::Engine(path) | StaticPage::Pair(path) => path.in_locale(locale),
                StaticPage::Section(k) if docs.has(locale, *k) => {
                    section_path(*k).in_locale(locale)
                }
                StaticPage::Section(_) => return None,
                StaticPage::Thanks => THANKS.in_locale(locale),
            },
        })
    }

    /// Whether search engines may index the page's version in `locale`.
    pub fn indexed_in(&self, locale: Locale) -> bool {
        match self {
            Page::Static(StaticPage::Pair(_)) => locale.reviewed(),
            Page::Static(StaticPage::Thanks) => false,
            Page::Converter | Page::Static(_) => true,
        }
    }

    /// The page's versions search engines may index, by locale.
    pub fn versions<'a>(
        &'a self,
        docs: &'a Docs,
    ) -> impl Iterator<Item = (Locale, LocalPath)> + 'a {
        Locale::ALL
            .iter()
            .filter(move |&&l| self.indexed_in(l))
            .filter_map(move |&l| self.in_locale(l, docs).map(|path| (l, path)))
    }
}

/// The same page in `to`, or `to`'s converter when the page has no version there.
pub fn page_in(page: &Page, to: Locale, docs: &Docs) -> LocalPath {
    page.in_locale(to, docs).unwrap_or_else(|| home(to))
}

/// One version of a page for `hreflang`: the language tag and the version's path.
#[derive(Debug, PartialEq, Eq)]
pub struct Alternate {
    pub tag: &'static str,
    pub path: LocalPath,
}

impl Alternate {
    /// The version's full URL.
    pub fn url(&self) -> String {
        self.path.url()
    }
}

/// The versions of `page` for `hreflang`: each version search engines may index, then
/// `x-default`; none for a page indexed nowhere.
pub fn alternates(page: &Page, docs: &Docs) -> Vec<Alternate> {
    let mut versions: Vec<Alternate> = page
        .versions(docs)
        .map(|(l, path)| Alternate {
            tag: l.lang_tag(),
            path,
        })
        .collect();
    if !versions.is_empty() {
        versions.push(Alternate {
            tag: "x-default",
            path: page_in(page, Locale::En, docs),
        });
    }
    versions
}

/// A document's internal link, pointed at the same page in `locale`.
pub fn local_href(path: &str, locale: Locale, docs: &Docs) -> LocalPath {
    let english = SitePath::new(path);
    match SectionKey::ALL
        .iter()
        .find(|&&k| english == section_path(k))
    {
        Some(&k) => href(NavTarget::Section(k), locale, docs),
        None => english.in_locale(locale),
    }
}

#[cfg(test)]
mod tests {
    use serde_json::{json, Map, Value};

    use super::*;

    fn nav_links(docs: &Docs) -> Value {
        let hrefs = |targets: &[NavTarget], locale| -> Vec<String> {
            targets
                .iter()
                .map(|&t| href(t, locale, docs).to_string())
                .collect()
        };
        Value::Object(
            Locale::ALL
                .iter()
                .map(|&l| {
                    (
                        l.code().to_owned(),
                        json!({ "nav": hrefs(NAV, l), "footer": hrefs(FOOTER, l) }),
                    )
                })
                .collect::<Map<_, _>>(),
        )
    }

    #[test]
    fn every_locale_links_nav_and_footer_to_the_recorded_addresses() {
        let recorded: Value =
            serde_json::from_str(include_str!("../tests/golden/nav-links.json")).unwrap();
        assert_eq!(nav_links(crate::fixtures::docs()), recorded);
    }

    #[test]
    fn a_translated_section_switches_to_its_translation() {
        let docs = crate::fixtures::docs();
        assert_eq!(
            page_in(
                &Page::Static(StaticPage::Section(SectionKey::Faq)),
                Locale::Pl,
                docs
            )
            .to_string(),
            "/pl/faq/"
        );
    }

    #[test]
    fn a_translated_section_switches_back_to_english() {
        let docs = crate::fixtures::docs();
        assert_eq!(
            page_in(
                &Page::Static(StaticPage::Section(SectionKey::Faq)),
                Locale::En,
                docs
            )
            .to_string(),
            "/faq/"
        );
    }

    fn polish_without_terms() -> Docs {
        Docs::with_sections(|l| match l {
            Locale::En => &[SectionKey::Faq, SectionKey::Terms],
            _ => &[SectionKey::Faq],
        })
    }

    #[test]
    fn an_untranslated_section_switches_to_the_converter() {
        let docs = polish_without_terms();
        assert_eq!(
            page_in(
                &Page::Static(StaticPage::Section(SectionKey::Terms)),
                Locale::Pl,
                &docs
            )
            .to_string(),
            "/pl/"
        );
    }

    #[test]
    fn a_document_link_to_a_note_map_points_at_the_page_in_the_readers_language() {
        let docs = crate::fixtures::docs();
        assert_eq!(
            local_href("/engines/", Locale::Pl, docs).to_string(),
            "/pl/engines/"
        );
    }

    #[test]
    fn a_document_link_to_a_section_points_at_the_page_in_the_readers_language() {
        let docs = crate::fixtures::docs();
        assert_eq!(
            local_href("/faq/", Locale::Pl, docs).to_string(),
            "/pl/faq/"
        );
    }

    #[test]
    fn a_document_link_for_an_english_reader_stays_unprefixed() {
        let docs = crate::fixtures::docs();
        assert_eq!(
            local_href("/engines/", Locale::En, docs).to_string(),
            "/engines/"
        );
    }

    #[test]
    fn a_note_map_page_switches_to_the_same_page_in_another_locale() {
        let docs = crate::fixtures::docs();
        let page = Page::Static(StaticPage::Engine(SitePath::new("/engines/ezdrummer/")));
        assert_eq!(
            page_in(&page, Locale::Pl, docs).to_string(),
            "/pl/engines/ezdrummer/"
        );
    }

    #[test]
    fn a_note_map_page_lists_every_locale_and_the_default() {
        let docs = crate::fixtures::docs();
        assert_eq!(
            alternates(&StaticPage::NoteMaps.into(), docs).len(),
            Locale::ALL.len() + 1
        );
    }

    #[test]
    fn a_pair_page_is_indexed_only_in_reviewed_locales() {
        let pair = Page::Static(StaticPage::Pair(pair_href("addictive-drums2-to-ezdrummer")));
        for &l in Locale::ALL {
            assert_eq!(pair.indexed_in(l), l.reviewed(), "{l:?}");
        }
    }

    #[test]
    fn every_other_page_is_indexed_in_every_locale() {
        let note_maps = Page::from(StaticPage::NoteMaps);
        assert!(Locale::ALL.iter().all(|&l| note_maps.indexed_in(l)));
        assert!(Locale::ALL
            .iter()
            .all(|&l| Page::Static(StaticPage::Section(SectionKey::Faq)).indexed_in(l)));
    }

    #[test]
    fn a_pair_page_lists_the_reviewed_locales_and_the_default() {
        let pair = Page::Static(StaticPage::Pair(pair_href("addictive-drums2-to-ezdrummer")));
        let tags: Vec<&str> = alternates(&pair, crate::fixtures::docs())
            .iter()
            .map(|a| a.tag)
            .collect();
        let reviewed: Vec<&str> = Locale::ALL
            .iter()
            .filter(|l| l.reviewed())
            .map(|l| l.lang_tag())
            .chain(["x-default"])
            .collect();
        assert_eq!(tags, reviewed);
    }

    fn versions(page: &Page, docs: &Docs) -> Vec<(&'static str, String)> {
        alternates(page, docs)
            .into_iter()
            .map(|a| (a.tag, a.path.to_string()))
            .collect()
    }

    fn faq_versions() -> Vec<(&'static str, String)> {
        versions(
            &Page::Static(StaticPage::Section(SectionKey::Faq)),
            crate::fixtures::docs(),
        )
    }

    fn version(tag: &'static str, path: &str) -> (&'static str, String) {
        (tag, path.to_owned())
    }

    #[test]
    fn a_translated_section_lists_every_locale_and_the_default() {
        assert_eq!(faq_versions().len(), Locale::ALL.len() + 1);
    }

    #[test]
    fn a_translated_section_lists_english_first() {
        assert_eq!(faq_versions().first(), Some(&version("en", "/faq/")));
    }

    #[test]
    fn a_translated_section_lists_its_polish_version() {
        assert!(faq_versions().contains(&version("pl", "/pl/faq/")));
    }

    #[test]
    fn a_translated_section_lists_its_brazilian_portuguese_version() {
        assert!(faq_versions().contains(&version("pt-BR", "/pt/faq/")));
    }

    #[test]
    fn a_translated_section_lists_its_simplified_chinese_version() {
        assert!(faq_versions().contains(&version("zh-Hans", "/zh/faq/")));
    }

    #[test]
    fn a_translated_section_lists_the_default_last() {
        assert_eq!(faq_versions().last(), Some(&version("x-default", "/faq/")));
    }

    #[test]
    fn a_section_only_english_has_lists_english_and_the_default() {
        assert_eq!(
            alternates(
                &Page::Static(StaticPage::Section(SectionKey::Terms)),
                &polish_without_terms()
            )
            .len(),
            2
        );
    }
}
