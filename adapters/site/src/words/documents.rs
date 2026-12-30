use std::{borrow::Borrow, collections::HashMap};

use serde::Deserialize;

use super::messages::{I18nError, Locale, PerLocale, SectionKey};

#[derive(Deserialize)]
#[serde(untagged)]
pub enum Inline {
    Text(String),
    Link { text: String, href: String },
}

impl Inline {
    pub fn plain(&self) -> &str {
        match self {
            Inline::Text(t) | Inline::Link { text: t, .. } => t,
        }
    }

    pub fn href(&self) -> Option<&str> {
        match self {
            Inline::Text(_) => None,
            Inline::Link { href, .. } => Some(href),
        }
    }

    /// Links off the site open in a new tab.
    pub fn external(&self) -> bool {
        self.href().is_some_and(|h| !h.starts_with('/'))
    }
}

#[derive(Deserialize)]
pub struct Qa {
    pub q: String,
    pub a: Vec<Inline>,
}

/// A step of the converter.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ConverterStep {
    File,
    Engines,
    Convert,
}

/// What the guide says about each of the converter's steps.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct StepBodies {
    file: String,
    engines: String,
    convert: String,
}

impl StepBodies {
    pub fn body(&self, step: impl Borrow<ConverterStep>) -> &str {
        match step.borrow() {
            ConverterStep::File => &self.file,
            ConverterStep::Engines => &self.engines,
            ConverterStep::Convert => &self.convert,
        }
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Block {
    P(Vec<Inline>),
    #[serde(rename = "converter-steps")]
    ConverterSteps(StepBodies),
    List(Vec<Vec<Inline>>),
    Faq(Vec<Qa>),
    H(String),
}

#[cfg(test)]
impl Block {
    /// The block's structure without its words: the kind, item counts and link targets,
    /// which every translation must keep.
    pub fn shape(&self) -> String {
        let links = |parts: &[Inline]| {
            parts
                .iter()
                .filter_map(Inline::href)
                .collect::<Vec<_>>()
                .join(",")
        };
        match self {
            Block::P(parts) => format!("p:[{}]", links(parts)),
            Block::ConverterSteps(_) => "converter-steps".to_owned(),
            Block::List(items) => format!(
                "list:{}:[{}]",
                items.len(),
                items.iter().map(|i| links(i)).collect::<Vec<_>>().join("|")
            ),
            Block::Faq(qas) => format!(
                "faq:{}:[{}]",
                qas.len(),
                qas.iter()
                    .map(|qa| links(&qa.a))
                    .collect::<Vec<_>>()
                    .join("|")
            ),
            Block::H(_) => "h".to_owned(),
        }
    }
}

/// A guide, FAQ or legal page in one locale.
pub struct ContentPage<'a> {
    pub heading: &'a str,
    pub blocks: &'a [Block],
}

/// Every locale's guide, FAQ and legal documents, by section.
pub struct Docs(PerLocale<HashMap<SectionKey, Vec<Block>>>);

impl Docs {
    fn parse(locale: Locale, json: &str) -> Result<HashMap<SectionKey, Vec<Block>>, I18nError> {
        let locale = locale.code();
        let raw: HashMap<String, Vec<Block>> = serde_json::from_str(json)
            .map_err(|source| I18nError::DocsSyntax { locale, source })?;
        let sections: HashMap<SectionKey, Vec<Block>> = raw
            .into_iter()
            .map(|(k, b)| {
                SectionKey::ALL
                    .iter()
                    .find(|s| s.key() == k)
                    .map(|&s| (s, b))
                    .ok_or(I18nError::UnknownSection { locale, key: k })
            })
            .collect::<Result<_, _>>()?;
        match SectionKey::ALL.iter().find(|k| !sections.contains_key(k)) {
            Some(k) => Err(I18nError::MissingSection {
                locale,
                key: k.key(),
            }),
            None => Ok(sections),
        }
    }

    fn checked() -> Result<Self, I18nError> {
        PerLocale::try_new(|l| Self::parse(l, l.docs())).map(Self)
    }

    /// Every locale's documents, embedded at build time.
    pub fn load() -> Self {
        Self::checked().expect("every locale's documents load, as every_locales_docs_load proves")
    }

    pub fn blocks(&self, locale: Locale, key: SectionKey) -> &[Block] {
        &self.0.get(locale)[&key]
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_locales_docs_load() {
        assert!(Docs::checked().is_ok());
    }

    #[test]
    fn docs_reject_an_unknown_section() {
        assert!(matches!(
            Docs::parse(Locale::En, r#"{ "nope": [] }"#),
            Err(I18nError::UnknownSection { key, .. }) if key == "nope"
        ));
    }

    #[test]
    fn docs_reject_a_language_without_a_section() {
        assert!(matches!(
            Docs::parse(Locale::Pl, r#"{ "guide": [], "faq": [] }"#),
            Err(I18nError::MissingSection { .. })
        ));
    }
}
