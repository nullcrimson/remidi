use std::{
    collections::{BTreeSet, HashMap, HashSet},
    sync::LazyLock,
};

use expect_test::expect_file;
use midiremap_daw::Daw;
use midiremap_kit::engine::Catalog;
use rayon::prelude::*;
use scraper::{ElementRef, Html, Selector};

use super::{
    digest::{digest, Tables},
    meta::{fit, DESCRIPTION_MAX, TITLE_MAX},
    pages::pair_summary,
    tip::TIP_LINKS,
    *,
};
use crate::{
    address::{home, href, NavTarget, THANKS},
    app_build::{AnalyticsScript, PageScript, SiteManifest},
    model::{Counts, PairPage, Tally},
    words::{Locale, Plain, SectionKey},
};

const ORIGIN: &str = "https://drumverter.com";

const STATIC_ASSETS: [&str; 6] = [
    "/favicon.ico",
    "/favicon-32x32.png",
    "/favicon-16x16.png",
    "/icon-192.png",
    "/apple-touch-icon.png",
    "/site.webmanifest",
];

const BEACON_TAG: &str = r#"<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon="{&#34;token&#34;: &#34;t&#34;}"></script>"#;
const STATS_TAG: &str = r#"<script defer src="https://cloud.umami.is/script.js" data-domains="example.com" data-website-id="w"></script>"#;

const LOCALE_TAG: &str =
    r#"<script type="module" src="/assets/site-pages-test.js" blocking="render"></script>"#;
const PRELOAD_TAG: &str = r#"<link rel="modulepreload" href="/assets/storage-test.js" />"#;
const FONT_TAG: &str = r#"<link rel="preload" href="/assets/plex-test.woff2" as="font" type="font/woff2" crossorigin />"#;

fn manifest() -> SiteManifest {
    let attrs = |pairs: &[(&str, &str)]| {
        pairs
            .iter()
            .map(|&(name, value)| (name.to_owned(), value.to_owned()))
            .collect()
    };
    SiteManifest {
        stylesheet: "/assets/index-test.css".to_owned(),
        content_security_policy: "default-src 'self'".to_owned(),
        analytics: vec![
            AnalyticsScript {
                src: "https://static.cloudflareinsights.com/beacon.min.js".to_owned(),
                attrs: attrs(&[("data-cf-beacon", r#"{"token": "t"}"#)]),
            },
            AnalyticsScript {
                src: "https://cloud.umami.is/script.js".to_owned(),
                attrs: attrs(&[("data-website-id", "w"), ("data-domains", "example.com")]),
            },
        ],
        page_script: PageScript {
            src: "/assets/site-pages-test.js".to_owned(),
            preload: vec!["/assets/storage-test.js".to_owned()],
        },
        font_preloads: vec!["/assets/plex-test.woff2".to_owned()],
    }
}

fn rendered() -> &'static [(String, String)] {
    static RENDERED: LazyLock<Vec<(String, String)>> = LazyLock::new(|| {
        let messages = crate::fixtures::messages();
        let docs = crate::fixtures::docs();
        render_site(crate::fixtures::site(), &manifest(), messages, docs).unwrap()
    });
    &RENDERED
}

/// An element's attributes, by name.
type Attrs = HashMap<String, String>;

fn attrs_of(element: ElementRef) -> Attrs {
    let attrs = element.value().attrs();
    attrs.map(|(k, v)| (k.to_owned(), v.to_owned())).collect()
}

fn has(attrs: &Attrs, name: &str, value: &str) -> bool {
    attrs.get(name).is_some_and(|v| v == value)
}

/// What the rules over every page ask of one.
struct Facts {
    path: &'static str,
    titles: Vec<String>,
    robots: Vec<String>,
    /// Where its links lead, but for the language menu and the offer of another language.
    links: Vec<String>,
    /// The labels the page marks as current.
    current: Vec<String>,
    /// Whether the header, and the footer's links, are kept out of search snippets.
    snippet_free: [bool; 2],
    /// The last link of the footer, and its words.
    footer_end: Option<(Attrs, String)>,
    /// How many tip cups the header has, and the one after everything else in it.
    cups: usize,
    cup: Option<Attrs>,
    has_language_trigger: bool,
    drum_maps: Vec<Attrs>,
    /// The links that open the converter in the page's language.
    converter_links: Vec<Attrs>,
    /// The table groups: whether the filter hides one with the exact rows, and its heading.
    groups: Vec<(bool, String)>,
}

/// Every page, parsed once.
fn facts() -> &'static [Facts] {
    static FACTS: LazyLock<Vec<Facts>> = LazyLock::new(|| {
        let selector = |css: &str| Selector::parse(css).unwrap();
        let (title, robots) = (selector("head > title"), selector("meta[name=robots]"));
        let link = selector("a[href]:not(#language-menu a):not(#lang-offer a)");
        let current = selector("[aria-current=page]");
        let quiet = ["[data-nosnippet] header", "footer [data-nosnippet] nav"].map(selector);
        let footer_link = selector("footer li:last-child a");
        let (cup, last_cup) = (
            selector("header .tip-head"),
            selector("header ul > li:last-child > a.tip-head"),
        );
        let trigger = selector("header #language-trigger");
        let drum_map = selector("[data-umami-event=drum-map-downloaded]");
        let (group, heading) = (selector("tbody"), selector("th[scope=rowgroup]"));
        rendered()
            .par_iter()
            .map(|(path, html)| {
                let page = Html::parse_document(html);
                let converter = home(locale_and_rest(path).0).to_string();
                let attr = |css: &Selector, name: &str| {
                    page.select(css)
                        .filter_map(|e| e.value().attr(name).map(str::to_owned))
                        .collect()
                };
                Facts {
                    path,
                    titles: page.select(&title).map(text).collect(),
                    robots: attr(&robots, "content"),
                    links: attr(&link, "href"),
                    current: page
                        .select(&current)
                        .map(|e| text(e).trim().to_owned())
                        .collect(),
                    snippet_free: quiet
                        .each_ref()
                        .map(|css| page.select(css).next().is_some()),
                    footer_end: page
                        .select(&footer_link)
                        .next_back()
                        .map(|e| (attrs_of(e), text(e).trim().to_owned())),
                    cups: page.select(&cup).count(),
                    cup: page.select(&last_cup).next_back().map(attrs_of),
                    has_language_trigger: page.select(&trigger).next().is_some(),
                    drum_maps: page.select(&drum_map).map(attrs_of).collect(),
                    converter_links: page
                        .select(&link)
                        .map(attrs_of)
                        .filter(|a| {
                            a["href"]
                                .strip_prefix(&converter)
                                .is_some_and(|rest| rest.is_empty() || rest.starts_with('#'))
                        })
                        .collect(),
                    groups: page
                        .select(&group)
                        .map(|e| {
                            let heading = e.select(&heading).next().map(text);
                            let exact = e.value().attr("data-outcome") == Some("exact");
                            (exact, heading.unwrap_or_default())
                        })
                        .collect(),
                }
            })
            .collect()
    });
    &FACTS
}

#[test]
fn the_site_serves_the_recorded_addresses() {
    let site = crate::fixtures::site();
    let elsewhere: Vec<String> = Locale::ALL
        .iter()
        .filter(|&&l| l != Locale::En)
        .map(|&l| home(l).file().replace("index.html", ""))
        .collect();
    let pages = rendered()
        .iter()
        .map(|(file, _)| file.clone())
        .chain([home(Locale::En).file()])
        .filter(|file| !elsewhere.iter().any(|l| file.starts_with(l.as_str())))
        .map(|file| format!("/{}", file.trim_end_matches("index.html")));
    let files = site.files().map(|(path, _)| path.to_string());
    let note_maps = site
        .engines
        .iter()
        .map(|page| page.engine.note_map().href.to_string());
    let served: BTreeSet<String> = pages.chain(files).chain(note_maps).collect();
    let listed: Vec<String> = served.into_iter().map(|path| path + "\n").collect();
    expect_file!["../../tests/golden/addresses.txt"].assert_eq(&listed.concat());
}

/// One page of each kind, and what each kind looks like translated.
const RECORDED: [(&str, Tables); 16] = [
    ("engines/index.html", Tables::Whole),
    ("engines/ezdrummer/index.html", Tables::Cut),
    ("engines/ujam-heavy/index.html", Tables::Cut),
    ("engines/ggd-invasion-halpern/index.html", Tables::Cut),
    ("convert/ggd-invasion-to-ezdrummer/index.html", Tables::Cut),
    (
        "convert/general-midi-to-superior-drummer3/index.html",
        Tables::Cut,
    ),
    ("faq/index.html", Tables::Cut),
    ("how-it-works/index.html", Tables::Cut),
    ("terms/index.html", Tables::Cut),
    ("report-an-issue/index.html", Tables::Cut),
    ("drum-maps/index.html", Tables::Cut),
    ("thanks/index.html", Tables::Cut),
    (
        "pl/convert/ggd-invasion-to-ezdrummer/index.html",
        Tables::Cut,
    ),
    ("pl/faq/index.html", Tables::Cut),
    ("pl/engines/ezdrummer/index.html", Tables::Cut),
    ("ja/engines/index.html", Tables::Cut),
];

#[test]
fn one_page_of_each_kind_says_what_was_recorded() {
    let pages: String = RECORDED
        .iter()
        .map(|&(path, tables)| format!("==== {path}\n{}\n", digest(page(path), tables)))
        .collect();
    expect_file!["../../tests/golden/pages.txt"].assert_eq(&pages);
}

#[test]
fn every_page_carries_the_policy_from_the_manifest() {
    for (path, html) in rendered() {
        let head = head_of(html);
        assert!(
                head.contains(
                    r#"<meta http-equiv="Content-Security-Policy" content="default-src &#39;self&#39;" />"#
                ),
                "{path}"
            );
    }
}

#[test]
fn every_page_carries_the_beacon_script_from_the_manifest() {
    for (path, html) in rendered() {
        assert_eq!(html.matches(BEACON_TAG).count(), 1, "{path}");
    }
}

#[test]
fn every_page_carries_the_stats_script_from_the_manifest() {
    for (path, html) in rendered() {
        assert_eq!(html.matches(STATS_TAG).count(), 1, "{path}");
    }
}

#[test]
fn no_page_shows_an_unformatted_placeable() {
    for (path, html) in rendered() {
        assert!(!html.contains("{$"), "{path}");
        assert!(!html.contains("{ $"), "{path}");
    }
}

#[test]
fn no_page_runs_inline_script() {
    for (path, html) in rendered() {
        for tag in html.split("<script").skip(1) {
            let open = tag.split('>').next().unwrap();
            assert!(
                open.contains("src=") || open.contains(r#"type="application/ld+json""#),
                "{path}: <script{open}>"
            );
        }
    }
}

#[test]
fn every_static_page_loads_the_page_script() {
    for (path, html) in rendered() {
        assert_eq!(html.matches(LOCALE_TAG).count(), 1, "{path}");
    }
}

#[test]
fn the_page_script_decides_the_language_offer_before_the_first_paint() {
    for (path, html) in rendered() {
        let head = head_of(html);
        assert!(head.contains(LOCALE_TAG), "{path}");
        assert!(head.contains(PRELOAD_TAG), "{path}");
    }
}

#[test]
fn a_page_in_the_web_fonts_preloads_them_in_its_head() {
    assert_eq!(head("engines/index.html").matches(FONT_TAG).count(), 1);
    assert_eq!(head("pl/engines/index.html").matches(FONT_TAG).count(), 1);
}

#[test]
fn a_page_in_system_fonts_preloads_no_font() {
    assert!(!page("ja/engines/index.html").contains(r#"as="font""#));
    assert!(!page("zh/engines/index.html").contains(r#"as="font""#));
}

#[test]
fn every_static_page_preloads_the_locale_chunks() {
    for (path, html) in rendered() {
        assert_eq!(html.matches(PRELOAD_TAG).count(), 1, "{path}");
    }
}

fn page(path: &str) -> &'static str {
    rendered()
        .iter()
        .find(|(p, _)| p == path)
        .map(|(_, h)| h.as_str())
        .unwrap()
}

#[test]
fn every_page_links_the_app_stylesheet() {
    for (path, html) in rendered() {
        assert!(
            html.contains(&format!(
                r#"<link rel="stylesheet" href="{}""#,
                manifest().stylesheet
            )),
            "{path}"
        );
    }
}

#[test]
fn no_page_has_inline_styles() {
    for (path, html) in rendered() {
        assert!(
            !html.contains("<style") && !html.contains("style=\""),
            "{path}"
        );
    }
}

fn templates() -> Vec<(String, String)> {
    let root = concat!(env!("CARGO_MANIFEST_DIR"), "/");
    let mut files: Vec<_> = std::fs::read_dir(format!("{root}templates"))
        .unwrap()
        .map(|entry| entry.unwrap().path())
        .collect();
    files.push(format!("{root}static/filter.js").into());
    files.sort();
    files
        .into_iter()
        .map(|path| {
            let name = path.file_name().unwrap().to_string_lossy().into_owned();
            (name, std::fs::read_to_string(&path).unwrap())
        })
        .collect()
}

#[test]
fn templates_stay_on_the_type_and_radius_scales_and_hold_no_styles() {
    let templates = templates();
    assert!(templates.len() >= 14, "{}", templates.len());
    for (name, template) in templates {
        for banned in ["text-[", "rounded-[", "text-t6", "style=", "<style"] {
            assert!(!template.contains(banned), "{name}: {banned}");
        }
    }
}

fn locale_and_rest(path: &str) -> (Locale, &str) {
    let locale = Locale::ALL
        .iter()
        .copied()
        .find(|l| !l.prefix().is_empty() && path.starts_with(&format!("{}/", l.prefix())))
        .unwrap_or(Locale::En);
    let rest = path.trim_start_matches(&format!("{}/", locale.prefix()));
    (locale, rest)
}

#[test]
fn every_page_labels_its_navigation_landmarks() {
    let messages = crate::fixtures::messages();
    for (path, html) in rendered() {
        let (locale, _) = locale_and_rest(path);
        let aria = |nav| format!(r#"<nav aria-label="{}""#, messages.get(locale, nav));
        assert!(html.contains(&aria(Plain::NavMain)), "{path}");
        assert!(html.contains(&aria(Plain::NavSite)), "{path}");
    }
}

#[test]
fn header_marks_the_current_section() {
    let messages = crate::fixtures::messages();
    for Facts { path, current, .. } in facts() {
        let (locale, rest) = locale_and_rest(path);
        let expected: Vec<&str> = if rest.starts_with("engines/") || rest.starts_with("convert/") {
            vec![messages.get(locale, Plain::NavNoteMaps)]
        } else if rest == "faq/index.html" {
            vec![messages.get(locale, SectionKey::Faq.label())]
        } else if rest == "how-it-works/index.html" {
            vec![messages.get(locale, SectionKey::Guide.label())]
        } else if rest == "drum-maps/index.html" {
            vec![messages.get(locale, Plain::NavDrumMaps)]
        } else {
            vec![]
        };
        assert_eq!(*current, expected, "{path}");
    }
}

#[test]
fn the_header_and_the_footer_stay_out_of_search_snippets() {
    for page in facts() {
        assert_eq!(page.snippet_free, [true, true], "{}", page.path);
    }
}

#[test]
fn pages_offer_a_large_icon_for_search_results() {
    for (path, html) in rendered() {
        assert!(
            html.contains(
                r#"<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />"#
            ),
            "{path}"
        );
    }
}

#[test]
fn every_footer_ends_with_a_tip_link_opening_in_a_new_tab_counted_from_the_footer() {
    for page in facts() {
        let (link, _) = page.footer_end.as_ref().unwrap();
        assert!(is_tip_link(link, "footer"), "{}: {link:?}", page.path);
    }
}

/// Whether `link` opens the tip page in a new tab and counts as a tip answered from `place` of a
/// static page.
fn is_tip_link(link: &Attrs, place: &str) -> bool {
    [
        ("href", TIP_LINKS.other.as_str()),
        ("target", "_blank"),
        ("rel", "noopener"),
        ("data-umami-event", "tip-answered"),
        ("data-umami-event-answer", "other"),
        ("data-umami-event-where", place),
        ("data-umami-event-site", "static"),
    ]
    .iter()
    .all(|(name, value)| has(link, name, value))
}

fn thanks_pages() -> Vec<String> {
    Locale::ALL
        .iter()
        .map(|&l| THANKS.in_locale(l).file())
        .collect()
}

fn other_pages() -> impl Iterator<Item = &'static Facts> {
    let thanks = thanks_pages();
    facts()
        .iter()
        .filter(move |page| !thanks.iter().any(|t| t == page.path))
}

#[test]
fn the_thanks_pages_carry_no_tip_cup_in_the_top_bar() {
    for file in thanks_pages() {
        assert!(!page(&file).contains("tip-head"), "{file}");
    }
}

#[test]
fn every_other_top_bar_ends_its_nav_with_one_tip_cup_after_the_language_menu() {
    for page in other_pages() {
        assert_eq!(page.cups, 1, "{}", page.path);
        assert!(
            page.has_language_trigger && page.cup.is_some(),
            "{}",
            page.path
        );
    }
}

#[test]
fn every_tip_cup_is_a_tip_link_named_with_the_words_of_the_footers() {
    for page in other_pages() {
        let cup = page.cup.as_ref().unwrap();
        let (_, words) = page.footer_end.as_ref().unwrap();
        assert!(is_tip_link(cup, "header"), "{}: {cup:?}", page.path);
        assert!(!words.is_empty(), "{}", page.path);
        assert!(
            has(cup, "aria-label", words) && has(cup, "title", words),
            "{}: {cup:?}",
            page.path
        );
    }
}

#[test]
fn every_download_link_is_marked_with_its_kind() {
    for (path, html) in rendered() {
        assert_eq!(
            html.matches(r#" download=""#).count(),
            html.matches(r#"data-download=""#).count(),
            "{path}"
        );
    }
}

#[test]
fn the_tip_ask_is_carried_hidden_once_by_every_page_with_downloads_and_no_other() {
    for (path, html) in rendered() {
        let downloads = html.contains(r#" download=""#);
        let toasts: Vec<&str> = html
            .split('<')
            .filter(|tag| {
                tag.split('>')
                    .next()
                    .unwrap_or("")
                    .contains(" data-tip-toast")
            })
            .collect();
        assert_eq!(toasts.len(), usize::from(downloads), "{path}");
        assert!(
            toasts
                .iter()
                .all(|tag| tag.split('>').next().unwrap_or("").contains(" hidden")),
            "{path}"
        );
    }
}

fn select<'a>(scope: ElementRef<'a>, css: &str) -> Vec<ElementRef<'a>> {
    scope.select(&Selector::parse(css).unwrap()).collect()
}

fn text(element: ElementRef) -> String {
    element.text().collect()
}

fn texts(html: &str, css: &str) -> Vec<String> {
    select(Html::parse_document(html).root_element(), css)
        .into_iter()
        .map(text)
        .collect()
}

fn attrs(html: &str, css: &str, name: &str) -> Vec<String> {
    select(Html::parse_document(html).root_element(), css)
        .into_iter()
        .filter_map(|e| e.value().attr(name).map(str::to_owned))
        .collect()
}

fn page_text(html: &str) -> String {
    text(Html::parse_document(html).root_element())
}

fn structured_data(html: &str) -> serde_json::Value {
    let scripts = texts(html, r#"script[type="application/ld+json"]"#);
    serde_json::from_str(&scripts[0]).unwrap()
}

#[test]
fn the_faq_page_carries_structured_data() {
    for &l in Locale::ALL {
        let path = href(
            NavTarget::Section(SectionKey::Faq),
            l,
            crate::fixtures::docs(),
        );
        let html = page(&path.file());
        let names: Vec<String> = structured_data(html)["mainEntity"]
            .as_array()
            .unwrap()
            .iter()
            .map(|q| q["name"].as_str().unwrap().to_owned())
            .collect();
        assert_eq!(texts(html, "main h3"), names, "{}", l.code());
    }
}

#[test]
fn a_pair_page_counts_each_outcome_it_has_and_marks_only_missing_kit_drums_as_danger() {
    for p in &crate::fixtures::site().pairs {
        let (kit, percussion) = (p.tally.kit.dropped, p.tally.percussion.dropped);
        let expected: Vec<&str> = [
            (true, "neutral"),
            (p.tally.approximated() > 0, "bright"),
            (kit > 0, "danger"),
            (percussion > 0, "neutral"),
        ]
        .into_iter()
        .filter_map(|(shown, tone)| shown.then_some(tone))
        .collect();
        assert_eq!(
            attrs(pair_page(p), "span.tag", "data-tone"),
            expected,
            "{}",
            p.link.slug
        );
    }
}

fn pair_page(p: &PairPage) -> &'static str {
    page(&p.link.href().in_locale(Locale::En).file())
}

#[test]
fn a_pair_page_without_changes_says_every_note_lands_on_its_own_drum() {
    for p in &crate::fixtures::site().pairs {
        let none = format!(
            "Every {} note lands on its own drum in {}.",
            p.src.name, p.tgt.name
        );
        assert_eq!(
            page_text(pair_page(p)).contains(&none),
            p.tally.changes() == 0,
            "{}",
            p.link.slug
        );
    }
}

#[test]
fn a_pair_page_lists_merged_drums_only_when_it_approximates_some() {
    for p in &crate::fixtures::site().pairs {
        assert_eq!(
            !texts(pair_page(p), "ul.merge-list").is_empty(),
            p.tally.approximated() > 0,
            "{}",
            p.link.slug
        );
    }
}

#[test]
fn a_pair_page_names_the_drums_the_target_lacks_only_when_it_drops_some() {
    for p in &crate::fixtures::site().pairs {
        assert_eq!(
            page_text(pair_page(p)).contains(&format!("{} has no drum for ", p.tgt.name)),
            p.tally.dropped() > 0,
            "{}",
            p.link.slug
        );
    }
}

#[test]
fn an_all_exact_group_hides_with_the_exact_rows() {
    let pages: HashMap<&str, &Facts> = facts().iter().map(|page| (page.path, page)).collect();
    for p in &crate::fixtures::site().pairs {
        let expected: Vec<(bool, String)> = p
            .groups
            .iter()
            .map(|g| (g.all_exact(), g.family.to_string()))
            .collect();
        let path = p.link.href().in_locale(Locale::En).file();
        assert_eq!(pages[path.as_str()].groups, expected, "{path}");
    }
}

fn stylesheet() -> String {
    std::fs::read_to_string(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../app/src/index.css"
    ))
    .unwrap()
}

fn url_of(path: &str) -> String {
    format!("/{}", path.trim_end_matches("index.html"))
}

#[test]
fn a_description_longer_than_a_snippet_stays_whole() {
    let long = "A whole sentence well past the limit.".to_owned();
    let longer = format!("{long} And another one.");
    assert_eq!(fit(&longer, std::slice::from_ref(&long), &[], 10), long);
}

fn in_locale<R>(locale: Locale, f: impl FnOnce(&Texts) -> R) -> R {
    let messages = crate::fixtures::messages();
    let docs = crate::fixtures::docs();
    f(&Texts {
        messages,
        docs,
        locale,
    })
}

#[test]
fn engine_titles_lead_with_the_keyword() {
    let site = crate::fixtures::site();
    for p in &site.engines {
        let title = in_locale(Locale::En, |t| engine_meta(p, t).title());
        let head: String = title.chars().take(60).collect();
        assert!(head.contains("MIDI Note Map"), "{title}");
    }
}

#[test]
fn an_engines_description_names_the_drum_maps_where_they_fit() {
    let site = crate::fixtures::site();
    let bfd3 = site.engines.iter().find(|p| p.engine.id == "bfd3").unwrap();
    let description = in_locale(Locale::En, |t| engine_meta(bfd3, t).description);
    assert!(
        description.contains("Free Cubase, Reaper, Studio One, Ableton and Logic drum maps."),
        "{description}"
    );
}

#[test]
fn descriptions_end_on_a_whole_sentence() {
    let site = crate::fixtures::site();
    for &l in Locale::ALL {
        in_locale(l, |t| {
            let descriptions = site
                .engines
                .iter()
                .map(|p| engine_meta(p, t).description)
                .chain(
                    site.pairs
                        .iter()
                        .map(|p| pair_meta(&p.link, p.tally, t).description),
                )
                .chain(std::iter::once(index_meta(&site.index, t).description));
            for d in descriptions {
                assert!(d.ends_with(['.', '。']), "{d}");
            }
        });
    }
}

#[test]
fn every_page_has_one_h1() {
    for (path, html) in rendered() {
        assert_eq!(html.matches("<h1").count(), 1, "{path}");
    }
}

#[test]
fn every_page_has_its_canonical() {
    for (path, html) in rendered() {
        let canonical = format!(r#"<link rel="canonical" href="{ORIGIN}{}""#, url_of(path));
        assert!(html.contains(&canonical), "{path}");
    }
}

#[test]
fn every_page_has_one_title_that_fits_search_results() {
    for Facts { path, titles, .. } in facts() {
        assert_eq!(titles.len(), 1, "{path}");
        let length = titles[0].chars().count();
        assert!((1..=TITLE_MAX).contains(&length), "{path}: {}", titles[0]);
    }
}

#[test]
fn search_leaves_out_the_thanks_pages_and_the_pairs_of_unreviewed_locales() {
    for Facts { path, robots, .. } in facts() {
        let (locale, rest) = locale_and_rest(path);
        let expected: &[&str] = if rest == "thanks/index.html" {
            &["noindex"]
        } else if rest.starts_with("convert/") && !locale.reviewed() {
            &["noindex,follow"]
        } else {
            &[]
        };
        assert_eq!(robots, expected, "{path}");
    }
}

/// A page links its own language, and English only where its own has no such page.
#[test]
fn every_page_links_pages_of_its_own_language() {
    let served: HashSet<String> = rendered()
        .iter()
        .map(|(path, _)| url_of(path))
        .chain(Locale::ALL.iter().map(|&l| home(l).to_string()))
        .collect();
    for Facts { path, links, .. } in facts() {
        let (own, _) = locale_and_rest(path);
        for href in links {
            let target = href.split(['?', '#']).next().unwrap_or(href);
            if !served.contains(target) {
                continue;
            }
            let (linked, rest) = locale_and_rest(target.trim_start_matches('/'));
            let translated = format!("/{}/{rest}", own.prefix());
            assert!(
                linked == own || (linked == Locale::En && !served.contains(&translated)),
                "{path} links {href}"
            );
        }
    }
}

#[test]
fn midi_is_never_doubled_after_an_engine_name() {
    for (path, html) in rendered() {
        assert!(!html.contains("MIDI MIDI"), "{path}");
    }
}

#[test]
fn every_internal_link_resolves() {
    let pages = rendered();
    let mut known: HashSet<String> = pages.iter().map(|(p, _)| url_of(p)).collect();
    known.extend(Locale::ALL.iter().map(|&l| home(l).to_string()));
    known.insert(manifest().stylesheet);
    known.extend(manifest().page_script.preload);
    known.extend(manifest().font_preloads);
    known.extend(STATIC_ASSETS.iter().map(|s| s.to_string()));
    known.extend(
        crate::fixtures::site()
            .files()
            .map(|(path, _)| path.to_string()),
    );
    known.extend(
        crate::fixtures::site()
            .engines
            .iter()
            .map(|p| p.engine.note_map().href.to_string()),
    );
    for (path, html) in pages {
        for href in html
            .split("href=\"")
            .skip(1)
            .filter_map(|s| s.split('"').next())
        {
            let target = href.split(['?', '#']).next().unwrap_or(href);
            if target.starts_with('/') {
                assert!(known.contains(target), "{path} links to missing {href}");
            }
        }
    }
}

fn english_summary(counts: Tally) -> String {
    in_locale(Locale::En, |t| pair_summary(t, "A", "B", counts))
}

fn kit_tally(exact: usize, approximated: usize, dropped: usize) -> Tally {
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
fn pair_summary_agrees_in_number_for_single_counts() {
    assert_eq!(
            english_summary(kit_tally(1, 1, 1)),
            "Of 3 A notes, 1 maps exactly to B, 1 is approximated with the closest available drum, and 1 has no equivalent."
        );
}

#[test]
fn pair_summary_agrees_in_number_for_plural_counts() {
    assert_eq!(
            english_summary(kit_tally(2, 0, 3)),
            "Of 5 A notes, 2 map exactly to B, 0 are approximated with the closest available drum, and 3 have no equivalent."
        );
}

#[test]
fn converter_links_carry_known_distinct_engine_ids() {
    let maps = Catalog::builtin();
    let ids: HashSet<&str> = maps.ids().collect();
    let mut checked = 0;
    for (path, html) in rendered() {
        for href in html
            .split("href=\"")
            .skip(1)
            .filter_map(|s| s.split('"').next())
            .filter(|h| h.starts_with("/#"))
        {
            let query = href.trim_start_matches("/#").replace("&amp;", "&");
            let params: Vec<(&str, &str)> = query
                .split('&')
                .filter_map(|kv| kv.split_once('='))
                .collect();
            assert!(!params.is_empty(), "{path}: {href}");
            for (key, id) in &params {
                assert!(matches!(*key, "from" | "to"), "{path}: {href}");
                assert!(ids.contains(id), "{path}: unknown engine in {href}");
            }
            if let [(_, a), (_, b)] = params.as_slice() {
                assert_ne!(a, b, "{path}: {href}");
            }
            checked += 1;
        }
    }
    let site = crate::fixtures::site();
    let unpaired = site.pairs.iter().filter(|p| p.reverse.is_none()).count();
    assert_eq!(
        checked,
        site.engines.len() * 2 + site.pairs.len() + unpaired
    );
}

#[test]
fn names_are_escaped() {
    let mm = page("engines/ggd-modernmassive/index.html");
    let schema = texts(mm, r#"script[type="application/ld+json"]"#).concat();
    let markup = mm.replace(&schema, "");
    assert!(markup.contains("Modern &amp; Massive") || markup.contains("Modern &#38; Massive"));
    assert!(!markup.contains("Modern & Massive"));
}

fn description_fits(d: String) -> bool {
    d.chars().count() <= DESCRIPTION_MAX
}

#[test]
fn engine_descriptions_fit() {
    let site = crate::fixtures::site();
    in_locale(Locale::En, |t| {
        assert!(site
            .engines
            .iter()
            .all(|p| description_fits(engine_meta(p, t).description)));
    });
}

#[test]
fn pair_descriptions_fit() {
    let site = crate::fixtures::site();
    in_locale(Locale::En, |t| {
        let long: Vec<String> = site
            .pairs
            .iter()
            .map(|p| pair_meta(&p.link, p.tally, t).description)
            .filter(|d| d.chars().count() > DESCRIPTION_MAX)
            .collect();
        assert_eq!(long, Vec::<String>::new());
    });
}

#[test]
fn the_index_description_fits() {
    let site = crate::fixtures::site();
    in_locale(Locale::En, |t| {
        assert!(description_fits(index_meta(&site.index, t).description));
    });
}

#[test]
fn every_page_offers_the_language_menu() {
    for (path, html) in rendered() {
        assert!(html.contains(r#"id="language-menu""#), "{path}");
    }
}

const INVASION_TO_EZDRUMMER: &str = "convert/ggd-invasion-to-ezdrummer/index.html";
#[test]
fn a_pair_page_says_dropped_drums_stay_silent_only_when_it_drops_some() {
    let silent = "stay silent; their rows show only a note name.";
    assert!(page("convert/superior-drummer3-to-general-midi/index.html")
        .contains(&format!("Drums General MIDI lacks {silent}")));
    assert!(!page(INVASION_TO_EZDRUMMER).contains(silent));
}

#[test]
fn the_drum_maps_page_offers_every_engine_in_every_format() {
    let html = page("drum-maps/index.html");
    let site = crate::fixtures::site();
    assert_eq!(
        html.matches(r#"data-umami-event="drum-map-downloaded""#)
            .count(),
        site.drum_map_files.len() + site.index.hubs.len() * Daw::ALL.len()
    );
    let page = facts().iter().find(|p| p.path == "drum-maps/index.html");
    let maps = &page.unwrap().drum_maps;
    assert!(maps
        .iter()
        .all(|map| has(map, "data-umami-event-page", "drum-maps")));
}

#[test]
fn every_daw_has_a_picker_rule_in_the_stylesheet() {
    let css = stylesheet();
    for daw in Daw::ALL {
        let key = daw.key();
        assert!(
            css.contains(&format!(
                ":root:has(#daw-{key}:checked) [data-daw]:not([data-daw='{key}'])"
            )),
            "{key}"
        );
    }
}

#[test]
fn every_drum_map_download_names_its_daw() {
    for page in facts() {
        for map in &page.drum_maps {
            let daw = map.get("data-umami-event-daw");
            assert!(
                daw.is_some() && daw == map.get("data-daw"),
                "{}: {map:?}",
                page.path
            );
        }
    }
}

fn every_engine_slug() -> Vec<String> {
    let mut every: Vec<String> = crate::fixtures::site()
        .engines
        .iter()
        .map(|p| format!("{}/", p.engine.slug))
        .collect();
    every.sort();
    every
}

fn engine_slugs_in(path: &str, list: &str) -> Vec<String> {
    let html = Html::parse_document(page(path));
    let lists = select(html.root_element(), list);
    let mut slugs: Vec<String> = select(lists[0], r#"a[href^="/engines/"]"#)
        .into_iter()
        .filter_map(|a| a.value().attr("href")?.strip_prefix("/engines/"))
        .filter(|slug| !slug.is_empty())
        .map(str::to_owned)
        .collect();
    slugs.sort_unstable();
    slugs
}

#[test]
fn the_note_map_index_lists_every_engine_once_even_when_nested() {
    assert_eq!(
        engine_slugs_in("engines/index.html", "#engines"),
        every_engine_slug()
    );
}

#[test]
fn the_drum_maps_a_to_z_lists_every_engine_once_even_when_nested() {
    assert_eq!(
        engine_slugs_in("drum-maps/index.html", "#drum-maps > li:nth-child(2)"),
        every_engine_slug()
    );
}

#[test]
fn the_drum_maps_page_lists_the_hub_engines_first() {
    let html = page("drum-maps/index.html");
    let html = Html::parse_document(html);
    let groups = select(html.root_element(), "li[data-group]");
    assert_eq!(groups.len(), 2);
    assert_eq!(text(select(groups[0], "h3")[0]), "Most used");
    let first: Vec<&str> = select(groups[0], r#"li[data-q] a[href^="/engines/"]"#)
        .into_iter()
        .filter_map(|a| a.value().attr("href")?.split('/').nth(2))
        .collect();
    let hub_ids: Vec<String> = Catalog::builtin()
        .hubs()
        .iter()
        .map(|(engine, _)| engine.id().replace('_', "-"))
        .collect();
    assert_eq!(first, hub_ids);
}

fn head_of(html: &str) -> &str {
    html.split("</head>").next().unwrap()
}

fn head(path: &str) -> &'static str {
    head_of(page(path))
}

#[test]
fn english_section_descriptions_fit() {
    let messages = crate::fixtures::messages();
    for &k in SectionKey::ALL {
        assert!(
            messages.get(Locale::En, k.description()).chars().count() <= DESCRIPTION_MAX,
            "{}",
            k.key()
        );
    }
}

#[test]
fn every_converter_link_carries_the_stats_event() {
    let mut checked = 0;
    for page in facts() {
        for link in &page.converter_links {
            assert!(
                has(link, "data-umami-event", "converter-opened")
                    && link.contains_key("data-umami-event-page"),
                "{}: {link:?}",
                page.path
            );
            checked += 1;
        }
    }
    assert!(checked > facts().len());
}

#[test]
fn table_rows_are_one_unindented_line_each() {
    for (path, html) in rendered() {
        let (_, rest) = locale_and_rest(path);
        let engine_page = rest.starts_with("engines/") && rest != "engines/index.html";
        if !(engine_page || rest.starts_with("convert/")) {
            continue;
        }
        for body in html
            .split("<tbody")
            .skip(1)
            .filter_map(|rest| rest.split("</tbody>").next())
        {
            for line in body.lines().skip(1) {
                assert!(line.starts_with('<'), "{path}: {line:?}");
                if line.contains("<tr") {
                    assert!(line.contains("</tr>"), "{path}: {line:?}");
                }
            }
        }
    }
}

fn local_anchors(html: &str, scope: &str) -> Vec<String> {
    attrs(html, &format!(r##"{scope} a[href^="#"]"##), "href")
        .into_iter()
        .filter_map(|href| href.strip_prefix('#').map(str::to_owned))
        .filter(|id| id != "main")
        .collect()
}

#[test]
fn engine_pages_link_each_drum_group() {
    let messages = crate::fixtures::messages();
    let label = messages.get(Locale::En, Plain::MapsGroupsLabel);
    for p in &crate::fixtures::site().engines {
        let html = page(&p.engine.href().in_locale(Locale::En).file());
        let anchors: Vec<String> = p.groups.iter().map(|g| g.anchor()).collect();
        assert_eq!(
            local_anchors(html, &format!(r#"nav[aria-label="{label}"]"#)),
            anchors,
            "{}",
            p.engine.id
        );
    }
}

#[test]
fn every_group_anchor_names_a_table_on_the_page() {
    for p in &crate::fixtures::site().engines {
        let html = page(&p.engine.href().in_locale(Locale::En).file());
        let tables = attrs(html, "table[id]", "id");
        for id in local_anchors(html, "body") {
            assert!(tables.contains(&id), "{}: #{id}", p.engine.id);
        }
    }
}

#[test]
fn an_engine_with_groove_keys_says_where_they_start() {
    assert!(page("engines/ujam-heavy/index.html").contains("its own grooves from note 60 up"));
}

#[test]
fn an_engine_without_groove_keys_says_nothing_of_grooves() {
    assert!(!page("engines/ggd-invasion/index.html").contains("own grooves"));
}
