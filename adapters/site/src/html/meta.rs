use midiremap_daw::SITE_NAME;

use super::texts::Texts;
use crate::{
    address::{href, LocalPath, NavTarget, SitePath, DRUM_MAPS, NOTE_MAPS},
    model::{EnginePage, IndexPage, PairLink, Tally},
    words::{Phrase, Plain, SectionKey},
};

pub const DESCRIPTION_MAX: usize = 155;
/// The most characters a page's title may have before search engines cut it.
pub const TITLE_MAX: usize = 70;

/// A page's name, search snippet and canonical address.
pub struct Meta {
    /// The page's name, as links to it read.
    pub name: String,
    shorter_names: Vec<String>,
    pub description: String,
    pub canonical: String,
}

impl Meta {
    /// The page's title: its name and the site's, or, where that would run past
    /// [`TITLE_MAX`], a shorter name, then a name without the site's.
    pub fn title(&self) -> String {
        let branded = |name: &String| format!("{name} | {SITE_NAME}");
        let fallbacks: Vec<String> = self
            .shorter_names
            .iter()
            .map(branded)
            .chain(
                std::iter::once(&self.name)
                    .chain(&self.shorter_names)
                    .cloned(),
            )
            .collect();
        fit(&branded(&self.name), &fallbacks, &[], TITLE_MAX)
    }
}

pub fn fit(first: &str, fallbacks: &[String], rest: &[String], max: usize) -> String {
    let Some(mut out) = std::iter::once(first)
        .chain(fallbacks.iter().map(String::as_str))
        .find(|s| s.chars().count() <= max)
        .map(str::to_owned)
    else {
        return fallbacks
            .iter()
            .map(String::as_str)
            .fold(first, |shortest, s| {
                std::cmp::min_by_key(shortest, s, |s| s.chars().count())
            })
            .to_owned();
    };
    for sentence in rest {
        if out.chars().count() + 1 + sentence.chars().count() <= max {
            out = format!("{out} {sentence}");
        }
    }
    out
}

pub fn with_midi(name: &str) -> String {
    if name.ends_with("MIDI") {
        name.to_string()
    } else {
        format!("{name} MIDI")
    }
}

pub fn engine_meta(p: &EnginePage, texts: &Texts) -> Meta {
    let n = p.engine.name.as_str();
    let midi = with_midi(n);
    Meta {
        name: texts.say(Phrase::maps_engine_title(midi.as_str())),
        shorter_names: vec![texts.say(Phrase::maps_engine_title_long_name(n))],
        description: fit(
            &texts.say(Phrase::maps_engine_description(n, p.total)),
            &[texts.say(Phrase::maps_engine_description_short(n))],
            &[
                texts.get(Plain::MapsEngineDescriptionDrumMaps).to_owned(),
                texts.say(Phrase::maps_engine_description_more(midi.as_str())),
            ],
            DESCRIPTION_MAX,
        ),
        canonical: p.engine.href().in_locale(texts.locale).url(),
    }
}

/// A pair page's meta: the bare pair names it where the title phrase runs too long.
pub fn pair_meta(link: &PairLink, tally: Tally, texts: &Texts) -> Meta {
    let (src, tgt) = (link.src_name.as_str(), link.tgt_name.as_str());
    Meta {
        name: texts.say(Phrase::maps_pair_title(with_midi(src), tgt)),
        shorter_names: vec![link.title()],
        description: fit(
            &texts.say(Phrase::maps_pair_description(
                tally.approximated(),
                tally.dropped(),
                tally.exact(),
                src,
                tgt,
            )),
            &[texts.say(Phrase::maps_pair_description_short(src, tgt))],
            &[texts.get(Plain::MapsPairDescriptionMore).to_owned()],
            DESCRIPTION_MAX,
        ),
        canonical: link.href().in_locale(texts.locale).url(),
    }
}

pub fn section_meta(k: SectionKey, texts: &Texts) -> Meta {
    content_meta(
        texts.get(k.title()).to_owned(),
        texts.get(k.description()).to_owned(),
        &href(NavTarget::Section(k), texts.locale, texts.docs),
    )
}

pub fn content_meta(name: String, description: String, path: &LocalPath) -> Meta {
    Meta {
        name,
        shorter_names: Vec::new(),
        description,
        canonical: path.url(),
    }
}

/// A listing page's meta: its title, shorter titles and description for `count` entries, at
/// `path`.
fn listing_meta(
    texts: &Texts,
    title: fn(usize) -> Phrase<'static>,
    shorter_titles: &[fn(usize) -> Phrase<'static>],
    description: fn(usize) -> Phrase<'static>,
    count: usize,
    path: SitePath,
) -> Meta {
    Meta {
        name: texts.say(title(count)),
        shorter_names: shorter_titles.iter().map(|t| texts.say(t(count))).collect(),
        description: fit(&texts.say(description(count)), &[], &[], DESCRIPTION_MAX),
        canonical: path.in_locale(texts.locale).url(),
    }
}

pub fn index_meta(p: &IndexPage, texts: &Texts) -> Meta {
    listing_meta(
        texts,
        Phrase::maps_index_title,
        &[],
        Phrase::maps_index_description,
        p.engine_count,
        NOTE_MAPS,
    )
}

pub fn drum_maps_meta(p: &IndexPage, texts: &Texts) -> Meta {
    listing_meta(
        texts,
        Phrase::drum_maps_title,
        &[Phrase::drum_maps_title_short],
        Phrase::drum_maps_description,
        p.engine_count,
        DRUM_MAPS,
    )
}
