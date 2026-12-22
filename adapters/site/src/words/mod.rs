//! What the site says: every locale's messages and documents, and the converter's steps as the
//! pages list them.

mod converter_step;
mod documents;
mod ftl_vars;
mod messages;
#[cfg(test)]
mod parity;

pub use self::{
    converter_step::{listed, ConverterStep, ShownStep, StepState, GUIDE_STEPS, PAIR_STEPS},
    documents::{Block, ContentPage, Docs, Inline},
    messages::{Closing, I18nError, Locale, Messages, Phrase, Plain, SectionKey},
};
