//! What the site says: every locale's messages and documents.

mod documents;
mod ftl_vars;
mod messages;
#[cfg(test)]
mod parity;

pub use self::{
    documents::{Block, ContentPage, ConverterStep, Docs, Inline},
    messages::{Closing, Locale, Messages, Phrase, Plain, SectionKey},
};
