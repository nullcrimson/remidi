use askama::Template;

use super::{schema::converter_schema, texts::Texts};
use crate::{
    address::{alternates, home, og_image_url, Alternate, LocalPath, Page, NOTE_MAPS},
    model::PairSummary,
    words::{Docs, Locale, Messages, Phrase, Plain},
};

/// What stops the built `index.html` from being localized.
#[derive(thiserror::Error, Debug)]
pub enum ShellError {
    #[error("no {0} marker in the app's index.html")]
    MissingMarker(&'static str),
    #[error(transparent)]
    Render(#[from] askama::Error),
}

const HEAD: (&str, &str) = ("<!--app-head-->", "<!--/app-head-->");
const NOSCRIPT: (&str, &str) = ("<!--app-noscript-->", "<!--/app-noscript-->");
const TITLE: (&str, &str) = ("<!--app-title-->", "<!--/app-title-->");

struct ShellLink {
    href: LocalPath,
    label: String,
}

#[derive(Template)]
#[template(
    source = r#"<h1 class="sr-only">{{ title }}</h1><nav class="sr-only" aria-label="{{ heading }}"><ul>{% for l in links %}<li><a href="{{ l.href }}">{{ l.label }}</a></li>{% endfor %}</ul></nav>"#,
    ext = "html"
)]
struct AppTitle<'a> {
    title: &'a str,
    heading: &'a str,
    links: Vec<ShellLink>,
}

fn popular_links(texts: &Texts, popular: &[PairSummary]) -> Vec<ShellLink> {
    let pairs = popular.iter().map(|PairSummary { link, .. }| ShellLink {
        href: texts.path(link.href()),
        label: texts.say(Phrase::maps_pair_link(&link.src_name, &link.tgt_name)),
    });
    let note_maps = std::iter::once(ShellLink {
        href: texts.path(NOTE_MAPS),
        label: texts.get(Plain::NavNoteMaps).to_owned(),
    });
    pairs.chain(note_maps).collect()
}

#[derive(Template)]
#[template(path = "app_head.html")]
struct AppHead<'a> {
    title: &'a str,
    description: &'a str,
    og_description: &'a str,
    twitter_description: &'a str,
    image_alt: &'a str,
    og_image: String,
    canonical: String,
    alternates: Vec<Alternate>,
    json_ld: String,
}

#[derive(Template)]
#[template(path = "app_noscript.html")]
struct AppNoscript<'a> {
    title: &'a str,
    noscript: &'a str,
    load_failed: &'a str,
    load_failed_reload: &'a str,
}

/// `html` with the text between two comment markers replaced: too little for an HTML rewriter.
fn replace_region(html: &str, (open, close): (&str, &str), with: &str) -> Option<String> {
    let start = html.find(open)? + open.len();
    let end = start + html[start..].find(close)?;
    Some(format!(
        "{}{}{}",
        &html[..start],
        with.trim_end(),
        &html[end..]
    ))
}

/// The converter's built `index.html` in `locale`: its title, descriptions, social cards,
/// schema, no-script text, load-failure notice and the links to the `popular` conversions
/// written from that locale's messages.
pub fn localize_shell(
    index_html: &str,
    locale: Locale,
    m: &Messages,
    docs: &Docs,
    popular: &[PairSummary],
) -> Result<String, ShellError> {
    let texts = Texts {
        messages: m,
        docs,
        locale,
    };
    let get = |id| texts.get(id);
    let canonical = home(locale).url();
    let site_root = home(Locale::En).url();
    let head = AppHead {
        title: get(Plain::ConverterTitle),
        description: get(Plain::ConverterDescription),
        og_description: get(Plain::ConverterOgDescription),
        twitter_description: get(Plain::ConverterTwitterDescription),
        image_alt: get(Plain::ConverterImageAlt),
        og_image: og_image_url(),
        alternates: alternates(&Page::Converter),
        json_ld: converter_schema(get(Plain::ConverterAppDescription), &canonical, &site_root),
        canonical,
    }
    .render()?;
    let noscript = AppNoscript {
        title: get(Plain::ConverterTitle),
        noscript: get(Plain::ConverterNoscript),
        load_failed: get(Plain::LoadFailed),
        load_failed_reload: get(Plain::LoadFailedReload),
    }
    .render()?;
    let html = replace_region(index_html, HEAD, &head).ok_or(ShellError::MissingMarker(HEAD.0))?;
    let html =
        replace_region(&html, NOSCRIPT, &noscript).ok_or(ShellError::MissingMarker(NOSCRIPT.0))?;
    let title = AppTitle {
        title: get(Plain::ConverterTitle),
        heading: get(Plain::MapsPopular),
        links: popular_links(&texts, popular),
    }
    .render()?;
    let html = replace_region(&html, TITLE, &title).ok_or(ShellError::MissingMarker(TITLE.0))?;
    Ok(html.replacen(
        r#"<html lang="en">"#,
        &format!(r#"<html lang="{}">"#, locale.lang_tag()),
        1,
    ))
}

#[cfg(test)]
mod tests {
    use expect_test::expect_file;

    use super::*;
    use crate::words::Locale;

    fn popular() -> &'static [PairSummary] {
        &crate::fixtures::site().popular
    }

    const MARKED: &str = "<html lang=\"en\"><head><!--app-head--><title>Drumverter</title><!--/app-head--></head><body><div id=\"root\"><!--app-title--><!--/app-title--></div><!--app-noscript--><!--/app-noscript--></body></html>";

    fn localized(html: &str, locale: Locale) -> Result<String, ShellError> {
        let (messages, docs) = (crate::fixtures::messages(), crate::fixtures::docs());
        localize_shell(html, locale, messages, docs, popular())
    }

    #[test]
    fn the_english_and_polish_shells_match_the_recorded_ones() {
        let shells = [Locale::En, Locale::Pl].map(|l| localized(MARKED, l).unwrap());
        expect_file!["../../tests/golden/shells.html"].assert_eq(&(shells.join("\n") + "\n"));
    }

    #[test]
    fn localizing_twice_gives_the_same_page() {
        let once = localized(MARKED, Locale::En).unwrap();
        assert_eq!(localized(&once, Locale::En).unwrap(), once);
    }

    #[test]
    fn a_shell_without_markers_is_an_error() {
        assert!(localized("<html></html>", Locale::En).is_err());
    }
}
