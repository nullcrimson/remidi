use std::iter::once;

use midiremap_kit::{canon::Canon, engine::EngineMap};
use midiremap_mapping::{resolve_on, MissingDrums};
use midiremap_smf::midi::{self, Channel};
use midly::{
    num::{u15, u24, u7},
    Format, Header, MetaMessage, MidiMessage, Smf, Timing, TrackEventKind,
};
use strum::VariantArray;

const TICKS_PER_BEAT: u16 = 480;
const TICKS_PER_STEP: u32 = TICKS_PER_BEAT as u32 / 2;
const TICKS_HELD: u32 = TICKS_PER_STEP / 2;
const _: () = assert!(TICKS_HELD <= TICKS_PER_STEP);
const STEPS_PER_BAR: u32 = 8;
const BARS: u32 = 2;
const STEPS: u32 = BARS * STEPS_PER_BAR;
const TEMPO_120_BPM: MetaMessage<'static> = MetaMessage::Tempo(u24::new(500_000));
const FOUR_FOUR: MetaMessage<'static> = MetaMessage::TimeSignature(4, 2, 24, 8);

#[derive(Clone, Copy, VariantArray)]
enum Voice {
    Crash,
    Kick,
    Snare,
    Hat,
}

impl Voice {
    fn drums(self) -> &'static [Canon] {
        match self {
            Self::Crash => &[Canon::CRASH, Canon::RACK_TOM],
            Self::Kick => &[Canon::KICK, Canon::FLOOR_TOM],
            Self::Snare => &[Canon::SNARE, Canon::RACK_TOM],
            Self::Hat => &[Canon::CLOSED_HAT, Canon::RIDE, Canon::SECOND_RACK_TOM],
        }
    }

    fn velocity_at(self, step: u32) -> Option<u7> {
        let in_bar = step % STEPS_PER_BAR;
        let velocity = match self {
            Self::Crash => (step == 0).then_some(120),
            Self::Kick => matches!(in_bar, 0 | 4 | 5).then_some(110),
            Self::Snare => matches!(in_bar, 2 | 6).then_some(105),
            Self::Hat if step == 0 => None,
            Self::Hat => Some(if in_bar.is_multiple_of(2) { 90 } else { 65 }),
        };
        velocity.map(u7::new)
    }
}

/// A short groove to try the converter with: two bars of 4/4 at 120 bpm on the drum channel,
/// eighth notes on the closed hi-hat (the ride on an engine without one) over kick and snare,
/// and a crash on the first beat. Each drum plays on the note `engine` plays it on, or on its
/// nearest stand-in's; a kit of toms alone plays the groove on its toms; a drum with none of
/// these is left out.
pub fn sample_file(engine: &EngineMap) -> Vec<u8> {
    let voices: Vec<(Voice, u7)> = Voice::VARIANTS
        .iter()
        .filter_map(|&voice| {
            let note = voice
                .drums()
                .iter()
                .find_map(|&drum| resolve_on(engine, drum, MissingDrums::Nearest).note())?;
            Some((voice, midi::note_key(note)))
        })
        .collect();
    let note = |message| TrackEventKind::Midi {
        channel: midi::channel_wire(Channel::DRUMS),
        message,
    };
    let steps = (0..STEPS).flat_map(|step| {
        let tick = step * TICKS_PER_STEP;
        let playing: Vec<(u7, u7)> = voices
            .iter()
            .filter_map(|&(voice, key)| voice.velocity_at(step).map(|vel| (key, vel)))
            .collect();
        let ons = playing
            .iter()
            .map(|&(key, vel)| (tick, note(MidiMessage::NoteOn { key, vel })));
        let offs = playing.iter().map(|&(key, _)| {
            let vel = u7::new(0);
            (tick + TICKS_HELD, note(MidiMessage::NoteOff { key, vel }))
        });
        ons.chain(offs).collect::<Vec<_>>()
    });
    let events = [TEMPO_120_BPM, FOUR_FOUR]
        .map(|meta| (0, TrackEventKind::Meta(meta)))
        .into_iter()
        .chain(steps)
        .chain(once((
            STEPS * TICKS_PER_STEP,
            TrackEventKind::Meta(MetaMessage::EndOfTrack),
        )));
    midi::write(&Smf {
        header: Header::new(
            Format::SingleTrack,
            Timing::Metrical(u15::new(TICKS_PER_BEAT)),
        ),
        tracks: vec![midi::track_at(events)],
    })
    .expect("writing one short track into memory cannot fail")
}

#[cfg(test)]
mod tests {
    use std::collections::BTreeSet;

    use midiremap_kit::engine::Catalog;
    use midiremap_smf::parts::ChannelScope;
    use midiremap_testkit::{engine_json, events, hit_keys, hits, DRUMS};

    use super::*;
    use crate::inspect::{note_hits, source_advice, SourceAdvice};

    const HITS_PER_GROOVE: u32 = 1 + 6 + 4 + 15;

    fn engine(notes: &[(u8, &str)]) -> EngineMap {
        EngineMap::from_json(&engine_json("kit", notes).to_string()).unwrap()
    }

    #[test]
    fn the_invasion_sample_matches_the_recorded_file() {
        let catalog = Catalog::builtin();
        assert_eq!(
            sample_file(catalog.get("ggd_invasion").unwrap()),
            include_bytes!("../../tests/golden/ggd_invasion-sample.mid")
        );
    }

    #[test]
    fn every_builtin_engines_sample_parses_and_that_engine_recognizes_its_every_hit() {
        let catalog = Catalog::builtin();
        let unrecognized: Vec<String> = catalog
            .engines()
            .filter_map(|engine| {
                let sample = sample_file(engine);
                let read = note_hits(&sample, ChannelScope::Auto).unwrap();
                let advised = source_advice(&catalog, &read, engine, None);
                let played = hits(&sample);
                (played != HITS_PER_GROOVE || advised.advice() != &SourceAdvice::Fits)
                    .then(|| format!("{}: {:?} of {played} hits", engine.id(), advised.advice()))
            })
            .collect();
        assert!(unrecognized.is_empty(), "{unrecognized:?}");
    }

    #[test]
    fn the_sample_plays_the_engines_own_kick_snare_closed_hat_and_crash() {
        let catalog = Catalog::builtin();
        let gm = catalog.get("general_midi").unwrap();
        let keys: BTreeSet<u8> = hit_keys(&sample_file(gm)).into_iter().collect();
        let own: BTreeSet<u8> = Voice::VARIANTS
            .iter()
            .map(|voice| gm.encode(voice.drums()[0]).unwrap().get())
            .collect();
        assert_eq!(keys, own);
    }

    #[test]
    fn the_sample_opens_on_the_crash_and_the_kick() {
        let kit = engine(&[
            (36, "kick.main"),
            (38, "snare1.hit"),
            (42, "hat.closed"),
            (49, "crash.1.hit"),
        ]);
        assert_eq!(hit_keys(&sample_file(&kit))[..3], [49, 36, 42]);
    }

    #[test]
    fn the_sample_is_on_the_drum_channel() {
        let kit = engine(&[(36, "kick.main"), (38, "snare1.hit")]);
        let bytes = sample_file(&kit);
        assert!(events(&bytes, 0)
            .iter()
            .all(|&(_, channel, _)| channel == DRUMS));
    }

    #[test]
    fn the_sample_is_two_bars_of_four_four_at_120_bpm() {
        let kit = engine(&[(36, "kick.main")]);
        let bytes = sample_file(&kit);
        let smf = midi::parse(&bytes).unwrap().into_parts().0;
        let track = &smf.tracks[0];
        let ticks: u32 = track.iter().map(|ev| ev.delta.as_int()).sum();
        let metas: Vec<MetaMessage> = track
            .iter()
            .filter_map(|ev| match ev.kind {
                TrackEventKind::Meta(meta) => Some(meta),
                _ => None,
            })
            .collect();
        assert_eq!(
            (smf.header.timing, ticks, metas),
            (
                Timing::Metrical(u15::new(480)),
                2 * 4 * 480,
                vec![
                    MetaMessage::Tempo(u24::new(500_000)),
                    MetaMessage::TimeSignature(4, 2, 24, 8),
                    MetaMessage::EndOfTrack,
                ]
            )
        );
    }

    #[test]
    fn a_drum_the_engine_lacks_plays_on_its_nearest_stand_in() {
        let kit = engine(&[(36, "kick.main"), (57, "crash.2.hit")]);
        let keys: BTreeSet<u8> = hit_keys(&sample_file(&kit)).into_iter().collect();
        assert_eq!(keys, BTreeSet::from([36, 57]));
    }

    #[test]
    fn the_ride_keeps_time_on_an_engine_without_a_closed_hi_hat() {
        let kit = engine(&[(36, "kick.main"), (45, "hat.open1"), (51, "ride.1")]);
        let keys: BTreeSet<u8> = hit_keys(&sample_file(&kit)).into_iter().collect();
        assert_eq!(keys, BTreeSet::from([36, 51]));
    }

    #[test]
    fn a_kit_of_toms_plays_the_groove_on_its_toms() {
        let kit = engine(&[
            (41, "tom.floor1.hit"),
            (45, "tom.rack2.hit"),
            (48, "tom.rack1.hit"),
        ]);
        let keys = hit_keys(&sample_file(&kit));
        assert_eq!(keys[..3], [48, 41, 45]);
        assert_eq!(keys.len(), HITS_PER_GROOVE as usize);
    }

    #[test]
    fn a_drum_with_no_stand_in_is_left_out() {
        let kit = engine(&[(36, "kick.main")]);
        assert_eq!(hit_keys(&sample_file(&kit)), [36; 6]);
    }
}
