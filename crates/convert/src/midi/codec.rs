//! A file read and written by `midly`, and what it had lost. `midly` negates the header's SMPTE
//! frame rate, so a rate of -128 panics where overflow checks are on: the dev profile here and the
//! fuzz workspace's release profile turn them off for `midly`, which then refuses the rate itself.

use std::error::Error;

use midly::Smf;
use serde::Serialize;

use super::{
    meter::{self, Meter, Position, Tick},
    track::{is_closed, TrackNo},
};

#[derive(thiserror::Error, Debug)]
pub enum CodecError {
    #[error("MIDI parse error")]
    Parse(#[source] Box<dyn Error + Send + Sync>),
    #[error("removed notes leave a gap longer than a MIDI delta time can hold")]
    DeltaOverflow,
    #[error("MIDI write error")]
    Write(#[source] std::io::Error),
}

/// What a file had lost before it was read: notes that were in it once and cannot be
/// converted.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub enum Damage {
    /// `track` stops without its End-of-Track after `events_read` events, the last at `at`:
    /// the rest of it was not in the file.
    TrackCut {
        track: TrackNo,
        at: Position,
        events_read: usize,
    },
    /// The file says it has `declared` tracks, and only `read` could be read.
    TracksMissing { declared: usize, read: usize },
}

/// A file as read, and what it had lost.
#[derive(Debug)]
pub(crate) struct Parsed<'a> {
    smf: Smf<'a>,
    damage: Vec<Damage>,
}

impl<'a> Parsed<'a> {
    /// The file's header and tracks.
    pub(crate) fn smf(&self) -> &Smf<'a> {
        &self.smf
    }

    /// The file, and what it had lost.
    pub(crate) fn into_parts(self) -> (Smf<'a>, Vec<Damage>) {
        (self.smf, self.damage)
    }
}

pub(crate) fn parse(bytes: &[u8]) -> Result<Parsed<'_>, CodecError> {
    let unreadable = |e: midly::Error| CodecError::Parse(Box::new(e));
    let (header, tracks) = midly::parse(bytes).map_err(unreadable)?;
    let (declared, _) = tracks.size_hint();
    let tracks = tracks.collect_tracks().map_err(unreadable)?;
    let smf = Smf { header, tracks };
    let damage = damage(&smf, declared);
    Ok(Parsed { smf, damage })
}

/// What `smf`, whose header declares `declared` tracks, had lost.
fn damage(smf: &Smf, declared: usize) -> Vec<Damage> {
    let meter = Meter::new(smf);
    let cut = smf.tracks.iter().enumerate().filter_map(|(index, track)| {
        let last_tick = meter::ticks(track)
            .last()
            .map_or_else(Tick::default, |(tick, _)| tick);
        (!is_closed(track)).then(|| Damage::TrackCut {
            track: TrackNo::at(index),
            at: meter.position(last_tick),
            events_read: track.len(),
        })
    });
    let read = smf.tracks.len();
    let missing = (declared > read).then_some(Damage::TracksMissing { declared, read });
    cut.chain(missing).collect()
}

pub(crate) fn write(smf: &Smf) -> Result<Vec<u8>, CodecError> {
    let mut bytes = Vec::new();
    smf.write_std(&mut bytes).map_err(CodecError::Write)?;
    Ok(bytes)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn riff(smf: &[u8]) -> Vec<u8> {
        let len = |n: usize| u32::try_from(n).unwrap().to_le_bytes();
        let mut riff = b"RIFF".to_vec();
        riff.extend(len(12 + smf.len()));
        riff.extend(b"RMIDdata");
        riff.extend(len(smf.len()));
        riff.extend(smf);
        riff
    }

    fn smf(timing: &[u8]) -> Vec<u8> {
        [
            b"MThd\0\0\0\x06\0\0\0\x01".as_slice(),
            timing,
            b"MTrk\0\0\0\x04\0\xff\x2f\0",
        ]
        .concat()
    }

    #[test]
    fn a_valid_smpte_rate_parses() {
        let good = smf(b"\xe7\x28");
        assert!(parse(&good).is_ok());
    }

    #[test]
    fn a_valid_smpte_rate_parses_inside_a_riff_wrapper() {
        let good = smf(b"\xe7\x28");
        assert!(parse(&riff(&good)).is_ok());
    }

    #[test]
    fn an_smpte_rate_of_minus_128_is_an_error() {
        let bad = smf(b"\x80\xe0");
        assert!(matches!(parse(&bad), Err(CodecError::Parse(_))));
    }

    #[test]
    fn an_smpte_rate_of_minus_128_inside_a_riff_wrapper_is_an_error() {
        let bad = smf(b"\x80\xe0");
        assert!(matches!(parse(&riff(&bad)), Err(CodecError::Parse(_))));
    }

    #[test]
    fn a_later_header_with_an_unreadable_rate_is_passed_over() {
        let good = smf(b"\xe7\x28");
        let later = [good.as_slice(), b"MThd\0\0\0\x06\0\0\0\x01\x80\xe0"].concat();
        assert_eq!(damage_of(&later), []);
    }

    #[test]
    fn codec_errors_keep_their_cause() {
        let err = parse(b"garbage").unwrap_err();
        assert_eq!(err.to_string(), "MIDI parse error");
        assert!(err.source().is_some_and(|e| !e.to_string().is_empty()));
    }

    const QUARTER: u8 = 0x60;
    const END_OF_TRACK: &[u8] = b"\x00\xff\x2f\x00";

    /// A file declaring `declared` tracks, timed by `timing`, holding
    /// `chunks` as its track chunks, each `(declared length, bytes)`.
    fn file(declared: u16, timing: &[u8], chunks: &[(usize, Vec<u8>)]) -> Vec<u8> {
        let mut out = b"MThd\0\0\0\x06\0\x01".to_vec();
        out.extend(declared.to_be_bytes());
        out.extend(timing);
        for (len, data) in chunks {
            out.extend(b"MTrk");
            out.extend(u32::try_from(*len).unwrap().to_be_bytes());
            out.extend(data);
        }
        out
    }

    /// `hits` drum hits a quarter apart.
    fn hits(hits: u8) -> Vec<u8> {
        (0..hits).flat_map(|_| [QUARTER, 0x99, 36, 100]).collect()
    }

    fn whole(data: Vec<u8>) -> (usize, Vec<u8>) {
        (data.len(), data)
    }

    fn damage_of(bytes: &[u8]) -> Vec<Damage> {
        parse(bytes).unwrap().damage
    }

    fn cut(track: usize, bar: u32, events_read: usize) -> Damage {
        Damage::TrackCut {
            track: TrackNo::at(track - 1),
            at: Position::Bar(meter::Bar::number(bar)),
            events_read,
        }
    }

    #[test]
    fn an_intact_file_has_no_damage() {
        let data = [hits(12), END_OF_TRACK.to_vec()].concat();
        assert_eq!(damage_of(&file(1, b"\0\x60", &[whole(data)])), []);
    }

    #[test]
    fn a_bad_event_cuts_its_track_after_the_events_before_it() {
        let data = [
            hits(10),
            b"\x60\xf4\x00".to_vec(),
            hits(5),
            END_OF_TRACK.to_vec(),
        ]
        .concat();
        assert_eq!(
            damage_of(&file(1, b"\0\x60", &[whole(data)])),
            [cut(1, 3, 10)]
        );
    }

    #[test]
    fn a_download_cut_between_events_cuts_the_track() {
        let full = [hits(12), END_OF_TRACK.to_vec()].concat();
        let data = hits(9);
        let bytes = file(1, b"\0\x60", &[(full.len(), data)]);
        assert_eq!(damage_of(&bytes), [cut(1, 3, 9)]);
    }

    #[test]
    fn a_download_cut_inside_an_event_cuts_the_track() {
        let full = [hits(12), END_OF_TRACK.to_vec()].concat();
        let data = full[..4 * 9 + 2].to_vec();
        let bytes = file(1, b"\0\x60", &[(full.len(), data)]);
        assert_eq!(damage_of(&bytes), [cut(1, 3, 9)]);
    }

    #[test]
    fn a_track_the_file_declares_but_lacks_is_missing() {
        let data = [hits(4), END_OF_TRACK.to_vec()].concat();
        assert_eq!(
            damage_of(&file(2, b"\0\x60", &[whole(data)])),
            [Damage::TracksMissing {
                declared: 2,
                read: 1
            }]
        );
    }

    #[test]
    fn a_cut_track_of_a_file_timed_in_frames_is_placed_by_its_tick() {
        let bytes = file(1, b"\xe7\x28", &[whole(hits(3))]);
        assert_eq!(
            damage_of(&bytes),
            [Damage::TrackCut {
                track: TrackNo::at(0),
                at: Position::Tick(Tick::at(3 * u32::from(QUARTER))),
                events_read: 3,
            }]
        );
    }

    #[test]
    fn junk_after_the_end_of_a_track_loses_nothing() {
        let data = [hits(4), END_OF_TRACK.to_vec(), b"\xf4\xf4".to_vec()].concat();
        assert_eq!(damage_of(&file(1, b"\0\x60", &[whole(data)])), []);
    }
}
