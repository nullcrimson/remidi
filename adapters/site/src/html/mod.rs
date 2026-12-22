//! The site as pages: each page's markup from a template, with its title, structured data and
//! frame, and the converter's own page in each language.

#[cfg(test)]
mod digest;
mod frame;
mod meta;
mod pages;
mod schema;
mod shell;
#[cfg(test)]
mod tests;
mod texts;
mod tip;

pub use self::{
    meta::{drum_maps_meta, engine_meta, index_meta, section_meta, summary_meta, Meta},
    pages::{render_site, RenderError},
    shell::{localize_shell, ShellError},
    texts::Texts,
};
