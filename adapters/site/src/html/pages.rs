use askama::Template;
use midiremap_daw::Daw;
use midiremap_note::OctaveBase;

use super::{
    frame::Frame,
    meta::{
        content_meta, drum_maps_meta, engine_meta, index_meta, pair_meta, section_meta, with_midi,
        Meta,
    },
    schema::{breadcrumb_schema, section_schema},
    steps::{DrumMapStep, Steps, DRUM_MAP_STEPS, GUIDE_STEPS, PAIR_STEPS},
    texts::Texts,
};
use crate::{
    address::{href, NavTarget, SitePath, StaticPage, DRUM_MAPS, NOTE_MAPS, THANKS},
    app_build::SiteManifest,
    model::{EnginePage, IndexPage, NoteRole, PairPage, PairSummary, Site, Tally},
    words::{
        Block, Closing, ContentPage, ConverterStep, Docs, Locale, Messages, Phrase, Plain,
        SectionKey,
    },
};

pub(super) fn pair_summary(texts: &Texts, src: &str, tgt: &str, tally: Tally) -> String {
    texts.say(Phrase::maps_pair_summary(
        tally.approximated(),
        tally.dropped(),
        tally.exact(),
        src,
        tgt,
        tally.total(),
    ))
}

fn pair_heading(p: &PairPage, texts: &Texts) -> String {
    texts.say(Phrase::maps_pair_heading(
        with_midi(&p.src.name),
        &p.tgt.name,
    ))
}

fn daw_steps<'a>(texts: &Texts<'a>) -> Vec<(Daw, &'a str)> {
    Daw::ALL
        .iter()
        .map(|&daw| (daw, texts.get(how_to_load(daw))))
        .collect()
}

/// The message telling how `daw` loads its drum map.
fn how_to_load(daw: Daw) -> Plain {
    match daw {
        Daw::Reaper => Plain::DrumMapsReaper,
        Daw::Cubase => Plain::DrumMapsCubase,
        Daw::StudioOne => Plain::DrumMapsStudioOne,
        Daw::AbletonLive => Plain::DrumMapsAbleton,
        Daw::Logic => Plain::DrumMapsLogic,
    }
}

#[derive(Template)]
#[template(path = "engine.html")]
struct EngineHtml<'a> {
    meta: Meta,
    frame: Frame<'a>,
    texts: &'a Texts<'a>,
    intro: String,
    page: &'a EnginePage,
}

#[derive(Template)]
#[template(path = "pair.html")]
struct PairHtml<'a> {
    meta: Meta,
    frame: Frame<'a>,
    texts: &'a Texts<'a>,
    heading: String,
    summary: String,
    rack: String,
    steps: Steps<ConverterStep>,
    page: &'a PairPage,
}

#[derive(Template)]
#[template(path = "index.html")]
struct IndexHtml<'a> {
    meta: Meta,
    frame: Frame<'a>,
    texts: &'a Texts<'a>,
    page: &'a IndexPage,
    popular: &'a [PairSummary],
}

#[derive(Template)]
#[template(path = "drum_maps.html")]
struct DrumMapsHtml<'a> {
    meta: Meta,
    frame: Frame<'a>,
    texts: &'a Texts<'a>,
    page: &'a IndexPage,
    steps: Steps<DrumMapStep>,
    daws: Vec<(Daw, &'a str)>,
}

#[derive(Template)]
#[template(path = "content.html")]
struct ContentHtml<'a> {
    meta: Meta,
    frame: Frame<'a>,
    texts: &'a Texts<'a>,
    page: &'a ContentPage<'a>,
    steps: Steps<ConverterStep>,
    closing: Closing,
}

#[derive(Template)]
#[template(path = "thanks.html")]
struct ThanksHtml<'a> {
    meta: Meta,
    frame: Frame<'a>,
    texts: &'a Texts<'a>,
}

/// Every static page in every locale: the note-map index, engine and pair pages, each
/// locale's translated sections and its thank-you page.
pub fn render_site(
    site: &Site,
    manifest: &SiteManifest,
    messages: &Messages,
    docs: &Docs,
) -> Result<Vec<(String, String)>, askama::Error> {
    let mut out = vec![];
    for &locale in Locale::ALL {
        let texts = Texts {
            messages,
            docs,
            locale,
        };
        out.extend(render_note_maps(site, manifest, &texts)?);
        out.extend(render_sections(manifest, &texts)?);
        out.push(render_thanks(manifest, &texts)?);
    }
    Ok(out)
}

fn render_thanks(
    manifest: &SiteManifest,
    texts: &Texts,
) -> Result<(String, String), askama::Error> {
    let path = THANKS.in_locale(texts.locale);
    let html = ThanksHtml {
        meta: content_meta(
            texts.get(Plain::ThanksTitle).to_owned(),
            texts.get(Plain::ThanksDescription).to_owned(),
            &path,
        ),
        frame: Frame::new(manifest, texts, StaticPage::Thanks, None),
        texts,
    }
    .render()?;
    Ok((path.file(), html))
}

fn render_note_maps(
    site: &Site,
    manifest: &SiteManifest,
    texts: &Texts,
) -> Result<Vec<(String, String)>, askama::Error> {
    let frame = |page, json_ld| Frame::new(manifest, texts, page, json_ld);
    let trail = |name: &str, path: &SitePath| {
        Some(breadcrumb_schema(&[
            (
                texts.get(Plain::NavNoteMaps),
                NOTE_MAPS.in_locale(texts.locale).url(),
            ),
            (name, path.in_locale(texts.locale).url()),
        ]))
    };
    let mut out = vec![(
        NOTE_MAPS.in_locale(texts.locale).file(),
        IndexHtml {
            meta: index_meta(&site.index, texts),
            frame: frame(StaticPage::NoteMaps, None),
            texts,
            page: &site.index,
            popular: &site.popular,
        }
        .render()?,
    )];
    out.push((
        DRUM_MAPS.in_locale(texts.locale).file(),
        DrumMapsHtml {
            meta: drum_maps_meta(&site.index, texts),
            frame: frame(StaticPage::DrumMaps, None),
            texts,
            page: &site.index,
            steps: DRUM_MAP_STEPS,
            daws: daw_steps(texts),
        }
        .render()?,
    ));
    for p in &site.engines {
        let path = p.engine.href();
        out.push((
            path.in_locale(texts.locale).file(),
            EngineHtml {
                meta: engine_meta(p, texts),
                frame: frame(p.page(), trail(&p.engine.name, &path)),
                texts,
                intro: texts.say(Phrase::maps_engine_intro(&p.engine.name, p.total)),
                page: p,
            }
            .render()?,
        ));
    }
    for p in &site.pairs {
        let path = p.link.href();
        out.push((
            path.in_locale(texts.locale).file(),
            PairHtml {
                meta: pair_meta(&p.link, p.tally, texts),
                frame: frame(p.page(), trail(&p.link.title(), &path)),
                texts,
                heading: pair_heading(p, texts),
                summary: pair_summary(texts, &p.src.name, &p.tgt.name, p.tally),
                rack: texts.say(Phrase::maps_pair_rack(with_midi(&p.src.name), &p.tgt.name)),
                steps: PAIR_STEPS,
                page: p,
            }
            .render()?,
        ));
    }
    Ok(out)
}

fn render_sections(
    manifest: &SiteManifest,
    texts: &Texts,
) -> Result<Vec<(String, String)>, askama::Error> {
    let mut out = vec![];
    for &k in SectionKey::ALL {
        let Some(blocks) = texts.docs.blocks(texts.locale, k) else {
            continue;
        };
        let path = href(NavTarget::Section(k), texts.locale, texts.docs);
        let page = ContentPage {
            heading: texts.get(k.heading()),
            blocks,
        };
        out.push((
            path.file(),
            ContentHtml {
                meta: section_meta(k, texts),
                frame: Frame::new(
                    manifest,
                    texts,
                    StaticPage::Section(k),
                    section_schema(k, &page, texts),
                ),
                texts,
                page: &page,
                steps: GUIDE_STEPS,
                closing: k.closing(),
            }
            .render()?,
        ));
    }
    Ok(out)
}
