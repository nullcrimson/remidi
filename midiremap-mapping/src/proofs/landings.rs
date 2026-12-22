use std::{collections::HashSet, fmt::Write};

use expect_test::expect_file;
use midiremap_kit::engine::EngineMap;
use midiremap_note::Note;
use rayon::prelude::*;

use super::{all_pairs, assert_none};
use crate::{Kept, Mapping, MissingDrums, Outcome, Unrecognized};

/// What becomes of `note`: how its drum lands, the drum, what plays it and where, and whether
/// only another drum could; or, for a note the source does not recognize, where it is kept.
fn fate(mapping: &Mapping, note: Note) -> String {
    let Some(outcome) = mapping.get(note) else {
        return match mapping.kept(note) {
            Some(Kept { note, plays }) => format!(
                "kept {} {}",
                note.get(),
                plays.map_or_else(|| "nothing".to_owned(), |c| c.to_string())
            ),
            None => "removed".to_owned(),
        };
    };
    let how = match outcome {
        Outcome::Direct(_) => "direct",
        Outcome::Fallback(_) => "stand-in",
        Outcome::Dropped { .. } => "dropped",
    };
    let played = outcome.played().map_or_else(
        || "nothing".to_owned(),
        |(drum, on)| format!("{drum} {}", on.get()),
    );
    let moved = outcome.moves_to_other_drum();
    format!("{how} {} {played} {moved}", outcome.canon())
}

/// The checksum of every note's [`fate`] from `src` to `tgt`, under each pair of settings.
fn landings(src: &EngineMap, tgt: &EngineMap) -> u32 {
    let mut said = String::new();
    for missing in [MissingDrums::Nearest, MissingDrums::Drop] {
        let mut mapping = Mapping::new(src, tgt, &Default::default(), missing);
        for unrecognized in [Unrecognized::Remove, Unrecognized::Keep] {
            mapping = mapping.with_unrecognized(unrecognized);
            for note in Note::ALL {
                writeln!(said, "{}", fate(&mapping, note)).unwrap();
            }
        }
    }
    crc32fast::hash(said.as_bytes())
}

#[test]
fn every_note_of_every_engine_pair_lands_where_it_was_recorded() {
    let lines: Vec<String> = all_pairs()
        .par_iter()
        .map(|&(src, tgt)| format!("{} {} {:08x}", src.id(), tgt.id(), landings(src, tgt)))
        .collect();
    if std::env::var_os("UPDATE_EXPECT").is_none() {
        let recorded: HashSet<&str> = include_str!("../../tests/golden/pairs.txt")
            .lines()
            .collect();
        let moved: Vec<String> = lines
            .iter()
            .filter(|line| !recorded.contains(line.as_str()))
            .cloned()
            .collect();
        assert_none(
            &moved,
            "pairs of engines land notes elsewhere than recorded",
        );
    }
    expect_file!["../../tests/golden/pairs.txt"].assert_eq(&(lines.join("\n") + "\n"));
}
