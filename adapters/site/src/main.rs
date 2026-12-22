//! Writes the site's static pages, and every file they offer, into the app's build.
//!
//! The modules use each other in one order, lowest first, held by review:
//!
//! - `words` uses no other module: what the site says;
//! - `address` uses `words`: where each page and file is;
//! - `model` uses both: what the site has;
//! - `html` uses all three and `app_build`, which reads what the app's build left;
//! - `note_map_pdf`, `sitemap` and `llms` are the other outputs, over `words`, `address`, `model`
//!   and, for `llms`, `html`.

mod address;
mod app_build;
#[cfg(test)]
mod fixtures;
mod html;
mod llms;
mod model;
mod note_map_pdf;
mod sitemap;
mod words;

use std::{
    fs,
    path::{Path, PathBuf},
    process::ExitCode,
};

use clap::Parser;
use midiremap_daw::SITE_NAME;
use midiremap_kit::engine::Catalog;

use crate::{
    address::{home, SITEMAP},
    app_build::{AppBuild, ManifestError},
    html::ShellError,
    model::{BuildError, Site},
    words::{Docs, Locale, Messages},
};

const FILTER_JS: &str = include_str!("../static/filter.js");

#[derive(Parser)]
#[command(about = format!("Generate {SITE_NAME}'s static engine and conversion pages"))]
struct Args {
    out_dir: PathBuf,
}

#[derive(thiserror::Error, Debug)]
pub enum SiteError {
    #[error(transparent)]
    Build(#[from] BuildError),
    #[error(transparent)]
    Manifest(#[from] ManifestError),
    #[error(transparent)]
    Shell(#[from] ShellError),
    #[error(transparent)]
    Render(#[from] askama::Error),
    #[error(transparent)]
    NoteMap(#[from] note_map_pdf::NoteMapError),
    #[error("cannot write {path}: {source}")]
    Write {
        path: PathBuf,
        source: std::io::Error,
    },
}

fn write(path: PathBuf, contents: impl AsRef<[u8]>) -> Result<(), SiteError> {
    let io = |source| SiteError::Write {
        path: path.clone(),
        source,
    };
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir).map_err(io)?;
    }
    fs::write(&path, contents).map_err(io)
}

fn run(out_dir: &Path) -> Result<usize, SiteError> {
    let AppBuild {
        index_html,
        manifest,
    } = AppBuild::read(out_dir)?;
    let site = Site::build(Catalog::shared())?;
    let messages = Messages::load();
    let docs = Docs::load();
    let pages = html::render_site(&site, &manifest, &messages, &docs)?;
    let written = pages.len();
    for (rel, page) in pages {
        write(out_dir.join(rel), &page)?;
    }
    for &l in Locale::ALL {
        write(
            out_dir.join(home(l).file()),
            &html::localize_shell(&index_html, l, &messages, &docs, &site.popular)?,
        )?;
    }
    let note_maps = note_map_pdf::note_map_files(&site)?;
    for (path, file) in site.files().chain(&note_maps) {
        write(out_dir.join(path.download()), file)?;
    }
    write(out_dir.join("filter.js"), FILTER_JS)?;
    write(
        out_dir.join(SITEMAP.download()),
        sitemap::sitemap(&site, &docs)?,
    )?;
    write(out_dir.join("robots.txt"), sitemap::robots())?;
    write(
        out_dir.join("llms.txt"),
        llms::llms_txt(&site, &messages, &docs),
    )?;
    Ok(written)
}

fn main() -> ExitCode {
    let Args { out_dir } = Args::parse();
    match run(&out_dir) {
        Ok(pages) => {
            println!(
                "wrote {pages} static pages and {} converter pages in {} languages, sitemap, robots.txt and llms.txt to {}",
                Locale::ALL.len(),
                Locale::ALL.len(),
                out_dir.display()
            );
            ExitCode::SUCCESS
        }
        Err(e) => {
            eprintln!("error: {e}");
            ExitCode::FAILURE
        }
    }
}
