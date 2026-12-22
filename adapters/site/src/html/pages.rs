use askama::Template;
use midiremap_daw::Daw;
use midiremap_note::OctaveBase;

use super::{
    frame::{Frame, PageKind},
    meta::{
        content_meta, drum_maps_meta, engine_meta, index_meta, pair_meta, section_meta, with_midi,
        Meta,
    },
    schema::{breadcrumb_schema, section_schema},
    texts::Texts,
};
use crate::{
    address::{
        href, NavTarget, Page, SitePath, DRUM_MAPS, DRUM_MAPS_PAGE, NOTE_MAPS, NOTE_MAPS_PAGE,
        THANKS, THANKS_PAGE,
    },
    app_build::SiteManifest,
    model::{EnginePage, IndexPage, NoteRole, PairPage, PairSummary, Site, Tally},
    words::{
        listed, Block, Closing, ContentPage, ConverterStep, Docs, Locale, Messages, Phrase, Plain,
        SectionKey, ShownStep, StepState, GUIDE_STEPS, PAIR_STEPS,
    },
};

/// What stops the static pages from being rendered.
#[derive(thiserror::Error, Debug)]
pub enum RenderError {
    #[error(transparent)]
    Template(#[from] askama::Error),
}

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

/// A step of the drum maps page.
#[derive(Clone, Copy, PartialEq, Eq)]
enum DrumMapStep {
    PickDaw,
    Load,
    Download,
}

/// The drum maps page's steps as it lists them.
const DRUM_MAP_STEPS: [ShownStep<DrumMapStep>; 3] = listed([
    (DrumMapStep::PickDaw, StepState::Current),
    (DrumMapStep::Load, StepState::Later),
    (DrumMapStep::Download, StepState::Later),
]);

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

const IN_NOTE_MAPS: Option<NavTarget> = Some(NavTarget::NoteMaps);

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
    steps: [ShownStep<ConverterStep>; 3],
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
    steps: [ShownStep<DrumMapStep>; 3],
    daws: Vec<(Daw, &'a str)>,
}

#[derive(Template)]
#[template(path = "content.html")]
struct ContentHtml<'a> {
    meta: Meta,
    frame: Frame<'a>,
    texts: &'a Texts<'a>,
    page: &'a ContentPage<'a>,
    steps: [ShownStep<ConverterStep>; 3],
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
) -> Result<Vec<(String, String)>, RenderError> {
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
        frame: Frame::new(manifest, texts, None, None, &THANKS_PAGE, PageKind::Doc),
        texts,
    }
    .render()?;
    Ok((path.file(), html))
}

fn render_note_maps(
    site: &Site,
    manifest: &SiteManifest,
    texts: &Texts,
) -> Result<Vec<(String, String)>, RenderError> {
    let frame = |page: Page, kind: PageKind, json_ld: Option<String>| {
        Frame::new(manifest, texts, IN_NOTE_MAPS, json_ld, &page, kind)
    };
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
            frame: frame(NOTE_MAPS_PAGE, PageKind::Index, None),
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
            frame: Frame::new(
                manifest,
                texts,
                Some(NavTarget::DrumMaps),
                None,
                &DRUM_MAPS_PAGE,
                PageKind::DrumMaps,
            ),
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
                frame: frame(p.page(), PageKind::Engine, trail(&p.engine.name, &path)),
                texts,
                intro: texts.say(Phrase::maps_engine_intro(&p.engine.name, p.total)),
                page: p,
            }
            .render()?,
        ));
    }
    for p in &site.pairs {
        let path = p.href();
        out.push((
            path.in_locale(texts.locale).file(),
            PairHtml {
                meta: pair_meta(p, texts),
                frame: frame(p.page(), PageKind::Pair, trail(&p.title(), &path)),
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
        let target = NavTarget::Section(k);
        let path = href(target, texts.locale, texts.docs);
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
                    Some(target),
                    section_schema(k, &page, texts),
                    &Page::Section(k),
                    PageKind::Doc,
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
