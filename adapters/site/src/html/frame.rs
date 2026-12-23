use super::{
    texts::{NavItem, Texts},
    tip::{TipAmount, TIP_LINKS},
};
use crate::{
    address::{
        alternates, home, og_image_url, page_in, Alternate, LocalPath, NavTarget, Page, StaticPage,
        FOOTER, NAV,
    },
    app_build::{AnalyticsScript, PageScript, SiteManifest},
    words::{Locale, Plain},
};

/// The page's kind, as the `page` of its events names it.
fn kind(page: &StaticPage) -> &'static str {
    match page {
        StaticPage::NoteMaps => "index",
        StaticPage::Engine(_) => "engine",
        StaticPage::Pair(_) => "pair",
        StaticPage::DrumMaps => "drum-maps",
        StaticPage::Section(_) | StaticPage::Thanks => "doc",
    }
}

/// Whether the page offers files to download, and so carries the tip ask its downloads raise.
fn asks_tip(page: &StaticPage) -> bool {
    match page {
        StaticPage::Engine(_) | StaticPage::Pair(_) | StaticPage::DrumMaps => true,
        StaticPage::NoteMaps | StaticPage::Section(_) | StaticPage::Thanks => false,
    }
}

/// The menu entry the page belongs to.
fn menu_entry(page: &StaticPage) -> Option<NavTarget> {
    match page {
        StaticPage::NoteMaps | StaticPage::Engine(_) | StaticPage::Pair(_) => {
            Some(NavTarget::NoteMaps)
        }
        StaticPage::DrumMaps => Some(NavTarget::DrumMaps),
        StaticPage::Section(k) => Some(NavTarget::Section(*k)),
        StaticPage::Thanks => None,
    }
}

/// A file a page offers to download, as its `data-download` names it for the page script,
/// which counts it toward the tip ask.
#[derive(Clone, Copy)]
pub enum DownloadKind {
    DrumMap,
    NoteMap,
    Rack,
}

impl std::fmt::Display for DownloadKind {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(match self {
            Self::DrumMap => "drum-map",
            Self::NoteMap => "note-map",
            Self::Rack => "rack",
        })
    }
}

/// Where a page links to the any-amount tip page: the footer's words, or the top bar's cup,
/// named by its words; each counted as `tip-answered` from its place.
#[derive(Clone, Copy)]
pub enum TipPlace {
    Footer,
    Header,
}

impl TipPlace {
    /// The place as the `where` of `tip-answered` names it.
    pub fn key(self) -> &'static str {
        match self {
            Self::Footer => "footer",
            Self::Header => "header",
        }
    }

    /// The link's look.
    pub fn class(self) -> &'static str {
        match self {
            Self::Footer => "prose-link tip-link",
            Self::Header => "tip-head",
        }
    }

    /// Whether the link is the cup alone, its words only its name and tooltip.
    pub fn is_icon(self) -> bool {
        matches!(self, Self::Header)
    }
}

/// The tip ask a page with downloads carries, hidden until the page script shows it.
pub struct TipToast<'a> {
    pub label: &'a str,
    pub ask: &'a str,
    pub close: &'a str,
    pub other: &'a str,
    pub amounts: &'static [TipAmount],
    pub other_href: &'static str,
}

impl<'a> TipToast<'a> {
    fn of(texts: &Texts<'a>) -> Self {
        Self {
            label: texts.get(Plain::TipAmounts),
            ask: texts.get(Plain::TipAsk),
            close: texts.get(Plain::Close),
            other: texts.get(Plain::TipOther),
            amounts: &TIP_LINKS.amounts,
            other_href: &TIP_LINKS.other,
        }
    }
}

pub struct LangItem {
    pub name: &'static str,
    pub tag: &'static str,
    pub code: &'static str,
    pub href: LocalPath,
    pub current: bool,
}

pub struct Offer<'a> {
    pub code: &'static str,
    pub tag: &'static str,
    pub href: LocalPath,
    pub text: &'a str,
}

pub struct Frame<'a> {
    pub lang: &'static str,
    pub og_image: String,
    pub code: String,
    pub menu_label: &'a str,
    pub dismiss: &'a str,
    pub languages: Vec<LangItem>,
    pub offers: Vec<Offer<'a>>,
    pub alternates: Vec<Alternate>,
    pub indexed: bool,
    pub css: &'a str,
    pub csp: &'a str,
    pub analytics: &'a [AnalyticsScript],
    pub page_script: &'a PageScript,
    pub font_preloads: &'a [String],
    pub skip: &'a str,
    pub nav_main: &'a str,
    pub nav_site: &'a str,
    pub nav: Vec<NavItem<'a>>,
    pub footer: Vec<NavItem<'a>>,
    pub tip: &'a str,
    pub tip_href: &'static str,
    pub tip_toast: Option<TipToast<'a>>,
    pub home: LocalPath,
    pub open_converter: &'a str,
    pub kind: &'static str,
    pub json_ld: Option<String>,
}

impl<'a> Frame<'a> {
    pub fn new(
        manifest: &'a SiteManifest,
        texts: &Texts<'a>,
        page: StaticPage,
        json_ld: Option<String>,
    ) -> Self {
        let here = texts.locale;
        let (kind, current) = (kind(&page), menu_entry(&page));
        let tip_toast = asks_tip(&page).then(|| TipToast::of(texts));
        let page = &Page::from(page);
        Self {
            lang: here.lang_tag(),
            og_image: og_image_url(),
            code: here.code().to_uppercase(),
            menu_label: texts.get(Plain::LangMenuLabel),
            dismiss: texts.get(Plain::NoticeDismiss),
            languages: Locale::ALL
                .iter()
                .map(|&l| LangItem {
                    name: l.native_name(),
                    tag: l.lang_tag(),
                    code: l.code(),
                    href: page_in(page, l, texts.docs),
                    current: l == here,
                })
                .collect(),
            offers: Locale::ALL
                .iter()
                .filter(|&&l| l != here)
                .filter_map(|&l| {
                    page.in_locale(l, texts.docs).map(|href| Offer {
                        code: l.code(),
                        tag: l.lang_tag(),
                        href,
                        text: texts.messages.get(l, Plain::LangOffer),
                    })
                })
                .collect(),
            alternates: alternates(page, texts.docs),
            indexed: page.indexed_in(here),
            css: &manifest.stylesheet,
            csp: &manifest.content_security_policy,
            analytics: &manifest.analytics,
            page_script: &manifest.page_script,
            font_preloads: if here.draws_text_with_web_fonts() {
                &manifest.font_preloads
            } else {
                &[]
            },
            skip: texts.get(Plain::SkipToContent),
            nav_main: texts.get(Plain::NavMain),
            nav_site: texts.get(Plain::NavSite),
            nav: texts.links(NAV, current),
            footer: texts.links(FOOTER, None),
            tip: texts.get(Plain::TipLink),
            tip_href: &TIP_LINKS.other,
            tip_toast,
            home: home(texts.locale),
            open_converter: texts.get(Plain::OpenConverter),
            kind,
            json_ld,
        }
    }
}
