use super::{
    texts::{NavItem, Texts},
    tip::{TipAmount, TIP_LINKS},
};
use crate::{
    address::{
        alternates, home, og_image_url, page_in, Alternate, LocalPath, NavTarget, Page, FOOTER, NAV,
    },
    app_build::{AnalyticsScript, PageScript, SiteManifest},
    words::{Locale, Plain},
};

#[derive(Clone, Copy)]
pub(super) enum PageKind {
    Index,
    Engine,
    Pair,
    DrumMaps,
    Doc,
}

impl std::fmt::Display for PageKind {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(match self {
            Self::Index => "index",
            Self::Engine => "engine",
            Self::Pair => "pair",
            Self::DrumMaps => "drum-maps",
            Self::Doc => "doc",
        })
    }
}

impl PageKind {
    /// Whether the page offers files to download, and so carries the tip ask its downloads raise.
    pub(super) fn asks_tip(self) -> bool {
        match self {
            Self::Engine | Self::Pair | Self::DrumMaps => true,
            Self::Index | Self::Doc => false,
        }
    }
}

/// A file a page offers to download, as its `data-download` names it for the page script,
/// which counts it toward the tip ask.
#[derive(Clone, Copy)]
pub(super) enum DownloadKind {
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
pub(super) enum TipPlace {
    Footer,
    Header,
}

impl TipPlace {
    /// The place as the `where` of `tip-answered` names it.
    pub(super) fn key(self) -> &'static str {
        match self {
            Self::Footer => "footer",
            Self::Header => "header",
        }
    }

    /// The link's look.
    pub(super) fn class(self) -> &'static str {
        match self {
            Self::Footer => "prose-link tip-link",
            Self::Header => "tip-head",
        }
    }

    /// Whether the link is the cup alone, its words only its name and tooltip.
    pub(super) fn is_icon(self) -> bool {
        matches!(self, Self::Header)
    }
}

/// The tip ask a page with downloads carries, hidden until the page script shows it.
pub(super) struct TipToast<'a> {
    pub(super) label: &'a str,
    pub(super) ask: &'a str,
    pub(super) close: &'a str,
    pub(super) other: &'a str,
    pub(super) amounts: &'static [TipAmount],
    pub(super) other_href: &'static str,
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

pub(super) struct LangItem {
    pub(super) name: &'static str,
    pub(super) tag: &'static str,
    pub(super) code: &'static str,
    pub(super) href: LocalPath,
    pub(super) current: bool,
}

pub(super) struct Offer<'a> {
    pub(super) code: &'static str,
    pub(super) tag: &'static str,
    pub(super) href: LocalPath,
    pub(super) text: &'a str,
}

pub(super) struct Frame<'a> {
    pub(super) lang: &'static str,
    pub(super) og_image: String,
    pub(super) code: String,
    pub(super) menu_label: &'a str,
    pub(super) dismiss: &'a str,
    pub(super) languages: Vec<LangItem>,
    pub(super) offers: Vec<Offer<'a>>,
    pub(super) alternates: Vec<Alternate>,
    pub(super) indexed: bool,
    pub(super) css: &'a str,
    pub(super) csp: &'a str,
    pub(super) analytics: &'a [AnalyticsScript],
    pub(super) page_script: &'a PageScript,
    pub(super) font_preloads: &'a [String],
    pub(super) skip: &'a str,
    pub(super) nav_main: &'a str,
    pub(super) nav_site: &'a str,
    pub(super) nav: Vec<NavItem<'a>>,
    pub(super) footer: Vec<NavItem<'a>>,
    pub(super) tip: &'a str,
    pub(super) tip_href: &'static str,
    pub(super) tip_toast: Option<TipToast<'a>>,
    pub(super) home: LocalPath,
    pub(super) open_converter: &'a str,
    pub(super) kind: PageKind,
    pub(super) json_ld: Option<String>,
}

impl<'a> Frame<'a> {
    pub(super) fn new(
        manifest: &'a SiteManifest,
        texts: &Texts<'a>,
        current: Option<NavTarget>,
        json_ld: Option<String>,
        page: &Page,
        kind: PageKind,
    ) -> Self {
        let here = texts.locale;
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
            tip_toast: kind.asks_tip().then(|| TipToast::of(texts)),
            home: home(texts.locale),
            open_converter: texts.get(Plain::OpenConverter),
            kind,
            json_ld,
        }
    }
}
