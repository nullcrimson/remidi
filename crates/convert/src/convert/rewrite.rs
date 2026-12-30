use std::collections::{BTreeMap, VecDeque};

use midiremap_mapping::{Mapping, Outcome};
use midiremap_note::Note;
use midly::{
    num::{u28, u7},
    MidiMessage, Smf, Track, TrackEvent, TrackEventKind,
};

use super::report::{Report, Tally, UnmappedFate};
use crate::{
    midi::{
        hit, is_closed, ticks, Channel, ChannelFilter, CodecError, NoteEvent, Release, Tick, Touch,
        END_OF_TRACK,
    },
    parts::TrackFilters,
};

/// The ticks since the last event written, which the next one written carries so that
/// timing does not shift when events are removed.
#[derive(Default)]
struct DeltaFold(u28);

impl DeltaFold {
    /// Folds in the `delta` of the next event read; a gap past the `u28` maximum fails.
    fn add(&mut self, delta: u28) -> Result<(), CodecError> {
        self.0 =
            u28::try_from(self.0.as_int() + delta.as_int()).ok_or(CodecError::DeltaOverflow)?;
        Ok(())
    }

    /// The delta the next event written carries: every delta folded in since the last one.
    fn take(&mut self) -> u28 {
        std::mem::take(&mut self.0)
    }
}

/// What a hit in scope is to the source: a drum it recognizes, with where that lands, or a
/// note it does not recognize.
#[derive(Debug, PartialEq, Eq, Clone, Copy)]
enum Heard {
    Recognized(Outcome),
    Unrecognized,
}

/// One event of a conversion as `step` decides it on its own; the key a release or a choke
/// goes to is decided by the track's [`Voicing`].
#[derive(Debug, PartialEq, Eq, Clone, Copy)]
enum Stepped<'a> {
    /// Stays as it is: an event that is no note hit on a channel the scope leaves alone.
    Pass(TrackEventKind<'a>),
    /// A hit on a channel the scope leaves alone: stays as it is, and the report counts it.
    Untouched(TrackEventKind<'a>),
    /// A hit on `source` on a channel in scope, `heard` as the source hears it: written on
    /// `key`, or removed when nothing plays it.
    Hit {
        channel: Channel,
        source: Note,
        vel: u7,
        key: Option<Note>,
        heard: Heard,
    },
    /// The release of `source` on a channel in scope; `mapped` is the key the mapping gives
    /// `source`, or `None` when nothing plays it.
    Off {
        channel: Channel,
        source: Note,
        vel: u7,
        form: Release,
        mapped: Option<Note>,
    },
    /// Poly aftertouch on `source` (a choke) on a channel in scope; `mapped` as for a release.
    Choke {
        channel: Channel,
        source: Note,
        vel: u7,
        mapped: Option<Note>,
    },
}

/// One event of a conversion, when `filter` accepts its channel moved to where `mapping`
/// plays its source note: a hit to the key of its destination, a release or a choke with the
/// key the mapping gives, for the voicing to follow when it holds no hit of that note.
fn step<'a>(mapping: &Mapping, filter: ChannelFilter, kind: TrackEventKind<'a>) -> Stepped<'a> {
    let Some(NoteEvent {
        channel,
        note: source,
        vel,
        touch,
    }) = NoteEvent::of(&kind)
    else {
        return Stepped::Pass(kind);
    };
    if !filter.accepts(channel) {
        return match touch {
            Touch::Hit => Stepped::Untouched(kind),
            Touch::Release(_) | Touch::Choke => Stepped::Pass(kind),
        };
    }
    let mapped = mapping.destination(source).map(|to| to.note());
    match touch {
        Touch::Hit => Stepped::Hit {
            channel,
            source,
            vel,
            key: mapped,
            heard: mapping
                .get(source)
                .map_or(Heard::Unrecognized, Heard::Recognized),
        },
        Touch::Release(form) => Stepped::Off {
            channel,
            source,
            vel,
            form,
            mapped,
        },
        Touch::Choke => Stepped::Choke {
            channel,
            source,
            vel,
            mapped,
        },
    }
}

/// How a hit still waiting for its release sounds on its key: on a note-on of its own, written
/// at `tick` as the event `at` of the output, or inside another hit's note-on of the same tick.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Sound {
    Written { at: usize, tick: Tick },
    Merged,
}

/// The hits of one source note on its key still waiting for their release, oldest first:
/// `closed` that sound no more, since another source note retriggered the key, then `open`.
#[derive(Default)]
struct Held {
    closed: usize,
    open: VecDeque<Sound>,
}

/// One track as it is converted: the events written so far, the ticks since the last one
/// written, the tick it has reached, and the hits of each source note on each key, the one
/// table that says what sounds there. A release takes the oldest open hit of its note. A hit on a key where another source note sounds is not written when the newest
/// note-on there is of the same tick: it merges into that note-on, which takes the higher
/// velocity, and a note ends when the last of the hits sounding in it ends. When that note-on
/// is older, the hit retriggers the key: every note-on still open there is released first,
/// with a `NoteOff` of velocity 0, and the releases and chokes of the hits it closes go.
#[derive(Default)]
struct Voicing<'a> {
    out: Track<'a>,
    fold: DeltaFold,
    tick: Tick,
    held: BTreeMap<(Channel, Note), BTreeMap<Note, Held>>,
    /// The source note that struck each key last: what rings there once every hit is released.
    ringing: BTreeMap<(Channel, Note), Note>,
    merged: u32,
}

impl<'a> Voicing<'a> {
    fn with_capacity(events: usize) -> Self {
        Self {
            out: Vec::with_capacity(events),
            ..Self::default()
        }
    }

    /// Reaches the next event, which came `delta` ticks after the one before it.
    fn reach(&mut self, delta: u28) -> Result<(), CodecError> {
        self.fold.add(delta)?;
        self.tick = self.tick.after(delta);
        Ok(())
    }

    /// Adds the event `stepped`, which came `delta` ticks after the one before it.
    fn push(&mut self, delta: u28, stepped: Stepped<'a>) -> Result<(), CodecError> {
        self.reach(delta)?;
        if let Some(kind) = self.voiced(stepped) {
            self.write(kind);
        }
        Ok(())
    }

    /// Whether the release or choke `stepped` of another track is about a hit here: one that waits
    /// for its release, or a key that was struck. One of a note nothing plays goes with its hits.
    fn concerns(&self, stepped: &Stepped) -> bool {
        match *stepped {
            Stepped::Off { mapped: None, .. } | Stepped::Choke { mapped: None, .. } => true,
            Stepped::Off {
                channel,
                source,
                mapped: Some(key),
                ..
            } => {
                let hits = self.held.get(&(channel, key));
                hits.is_some_and(|hits| hits.contains_key(&source))
            }
            Stepped::Choke {
                channel,
                mapped: Some(key),
                ..
            } => self.ringing.contains_key(&(channel, key)),
            Stepped::Pass(_) | Stepped::Untouched(_) | Stepped::Hit { .. } => false,
        }
    }

    /// The event `stepped` writes, or `None` when it goes.
    fn voiced(&mut self, stepped: Stepped<'a>) -> Option<TrackEventKind<'a>> {
        let event = |channel, note, vel, touch| {
            NoteEvent {
                channel,
                note,
                vel,
                touch,
            }
            .kind()
        };
        match stepped {
            Stepped::Pass(kind) | Stepped::Untouched(kind) => Some(kind),
            Stepped::Hit {
                channel,
                source,
                vel,
                key,
                ..
            } => {
                let key = key?;
                let sound = self.struck(channel, source, key, vel);
                self.ringing.insert((channel, key), source);
                let hits = self.held.entry((channel, key)).or_default();
                hits.entry(source).or_default().open.push_back(sound);
                (sound != Sound::Merged).then(|| event(channel, key, vel, Touch::Hit))
            }
            Stepped::Off {
                channel,
                source,
                vel,
                form,
                mapped,
            } => {
                let key = mapped?;
                self.released(channel, source, key)
                    .then(|| event(channel, key, vel, Touch::Release(form)))
            }
            Stepped::Choke {
                channel,
                source,
                vel,
                mapped,
            } => {
                let key = mapped?;
                let hits = self.held.get(&(channel, key));
                let held = hits
                    .and_then(|hits| hits.get(&source))
                    .is_some_and(|held| !held.open.is_empty());
                let rings = self
                    .ringing
                    .get(&(channel, key))
                    .is_none_or(|&last| last == source);
                (held || rings).then(|| event(channel, key, vel, Touch::Choke))
            }
        }
    }

    /// How a hit of `source` at `vel` sounds on `key`: on a note-on of its own when no other
    /// source note sounds there; merged into the newest note-on there when that is of this
    /// tick, which then takes the higher velocity; else on a note-on of its own after a
    /// retrigger of the key.
    fn struck(&mut self, channel: Channel, source: Note, key: Note, vel: u7) -> Sound {
        let written = |voicing: &Self| Sound::Written {
            at: voicing.out.len(),
            tick: voicing.tick,
        };
        let hits = self.held.entry((channel, key)).or_default();
        if hits
            .iter()
            .all(|(&note, held)| note == source || held.open.is_empty())
        {
            return written(self);
        }
        let sounding = hits.values().flat_map(|held| &held.open);
        let newest = sounding
            .filter_map(|sound| match *sound {
                Sound::Written { at, tick } => Some((at, tick)),
                Sound::Merged => None,
            })
            .max();
        match newest {
            Some((at, tick)) if tick == self.tick => {
                self.raise(at, vel);
                self.merged += 1;
                Sound::Merged
            }
            Some(_) | None => {
                self.retrigger(channel, key);
                written(self)
            }
        }
    }

    /// Releases `key` of `channel` for a hit that retriggers it: one `NoteOff` of velocity 0
    /// for each note-on still open there, and every hit sounding there closed.
    fn retrigger(&mut self, channel: Channel, key: Note) {
        let mut open = 0;
        for held in self.held.entry((channel, key)).or_default().values_mut() {
            held.closed += held.open.len();
            open += held.open.drain(..).filter(|&s| s != Sound::Merged).count();
        }
        let release = NoteEvent {
            channel,
            note: key,
            vel: u7::default(),
            touch: Touch::Release(Release::NoteOff),
        };
        for _ in 0..open {
            self.write(release.kind());
        }
    }

    /// Raises the velocity of the note-on written at `at`, which a [`Sound::Written`] names,
    /// to `vel` when it is lower.
    fn raise(&mut self, at: usize, vel: u7) {
        let TrackEventKind::Midi {
            message: MidiMessage::NoteOn { vel: written, .. },
            ..
        } = &mut self.out[at].kind
        else {
            unreachable!("a written hit names the note-on it wrote, and the output only grows");
        };
        *written = (*written).max(vel);
    }

    /// Whether the release of the oldest hit of `source` still held on `key` is written: not when
    /// a retrigger closed that hit, or it merged into another hit's note-on, or a hit merged into
    /// its own note-on still sounds: that hit then takes the note-on over, which goes on for it.
    /// A release of no hit is.
    fn released(&mut self, channel: Channel, source: Note, key: Note) -> bool {
        let hits = self.held.entry((channel, key)).or_default();
        let Some(held) = hits.get_mut(&source) else {
            return true;
        };
        let oldest = if held.closed > 0 {
            held.closed -= 1;
            Sound::Merged
        } else {
            held.open
                .pop_front()
                .expect("a source note is held only while it has hits")
        };
        if held.closed == 0 && held.open.is_empty() {
            hits.remove(&source);
        }
        let written = oldest != Sound::Merged;
        let heir = hits
            .values_mut()
            .flat_map(|held| &mut held.open)
            .find(|sound| written && **sound == Sound::Merged);
        match heir {
            Some(heir) => {
                *heir = oldest;
                false
            }
            None => written,
        }
    }

    fn write(&mut self, kind: TrackEventKind<'a>) {
        let delta = self.fold.take();
        self.out.push(TrackEvent { delta, kind });
    }

    /// The track written, closed with End-of-Track, and how many hits merged into another:
    /// a track that lacks its End-of-Track (a damaged file) gains it, carrying the delta of
    /// the events removed after the last one written.
    fn close(mut self) -> (Track<'a>, u32) {
        if !is_closed(&self.out) {
            self.write(END_OF_TRACK);
        }
        (self.out, self.merged)
    }
}

/// Adds to `report` what `stepped` is: a hit in scope, by where its drum lands or by its
/// note when the source does not recognize it, or a hit the scope leaves untouched.
fn tally(report: &mut Tally, stepped: &Stepped) {
    match *stepped {
        Stepped::Hit {
            heard: Heard::Recognized(outcome),
            ..
        } => report.record(outcome),
        Stepped::Hit {
            source,
            heard: Heard::Unrecognized,
            ..
        } => report.record_unmapped(source),
        Stepped::Untouched(_) => report.record_untouched(),
        Stepped::Pass(_) | Stepped::Off { .. } | Stepped::Choke { .. } => {}
    }
}

/// A release or choke in another track than the hits of its note.
struct Follower<'a> {
    tick: Tick,
    /// The index of its track, and its own in that track.
    track: usize,
    at: usize,
    kind: TrackEventKind<'a>,
}

/// What a [`Follower`] becomes, by its track and its place there; `None` when it goes.
type Followed<'a> = BTreeMap<(usize, usize), Option<TrackEventKind<'a>>>;

/// The one track of `smf` that holds every hit of a note, or `None` when several do.
fn homes(smf: &Smf, filters: &TrackFilters) -> BTreeMap<(Channel, Note), Option<usize>> {
    let mut homes = BTreeMap::new();
    for (index, (track, filter)) in smf.tracks.iter().zip(filters.iter()).enumerate() {
        let hits = track.iter().filter_map(|ev| hit(&ev.kind));
        for (channel, note) in hits.filter(|&(channel, _)| filter.own.accepts(channel)) {
            let home = homes.entry((channel, note)).or_insert(Some(index));
            *home = home.filter(|&home| home == index);
        }
    }
    homes
}

/// Where the releases and chokes go that `filters` let follow a hit in another track: that track
/// is played beside them, in the order a player merges tracks, and each is decided as if it lay
/// there. One that is about no hit there stays as it is, for it could end another drum's.
fn follow<'a>(
    smf: &Smf<'a>,
    mapping: &Mapping,
    filters: &TrackFilters,
) -> Result<Followed<'a>, CodecError> {
    let mut followers: Vec<(Channel, Note, Follower)> = Vec::new();
    for (track, (events, filter)) in smf.tracks.iter().zip(filters.iter()).enumerate() {
        for (at, (tick, ev)) in ticks(events).enumerate() {
            let Some(NoteEvent { channel, note, .. }) = NoteEvent::of(&ev.kind) else {
                continue;
            };
            if filter.follows.accepts(channel) && !filter.own.accepts(channel) {
                let kind = ev.kind;
                let follower = Follower {
                    tick,
                    track,
                    at,
                    kind,
                };
                followers.push((channel, note, follower));
            }
        }
    }
    let mut followed = Followed::new();
    if followers.is_empty() {
        return Ok(followed);
    }
    let homes = homes(smf, filters);
    let mut by_home: BTreeMap<usize, Vec<Follower>> = BTreeMap::new();
    for (channel, note, follower) in followers {
        if let Some(&Some(home)) = homes.get(&(channel, note)) {
            by_home.entry(home).or_default().push(follower);
        }
    }
    for (home, mut followers) in by_home {
        followers.sort_by_key(|f| (f.tick, f.track));
        let mut followers = followers.into_iter().peekable();
        let mut voicing = Voicing::default();
        let mut decide = |voicing: &mut Voicing<'a>, follower: Follower<'a>| {
            let stepped = step(mapping, ChannelFilter::ALL, follower.kind);
            if voicing.concerns(&stepped) {
                let place = (follower.track, follower.at);
                followed.insert(place, voicing.voiced(stepped));
            }
        };
        let filter = filters
            .iter()
            .nth(home)
            .map_or(ChannelFilter::NONE, |f| f.own);
        for (tick, ev) in ticks(&smf.tracks[home]) {
            while let Some(f) = followers.next_if(|f| (f.tick, f.track) < (tick, home)) {
                decide(&mut voicing, f);
            }
            voicing.push(ev.delta, step(mapping, filter, ev.kind))?;
        }
        for follower in followers {
            decide(&mut voicing, follower);
        }
    }
    Ok(followed)
}

/// The events of the track `index` stepped one by one through a [`Voicing`], or as `followed` has
/// them, tallied in `report`, and closed.
fn rewrite_track<'a>(
    (index, events): (usize, Track<'a>),
    mapping: &Mapping,
    filter: ChannelFilter,
    followed: &Followed<'a>,
    report: &mut Tally,
) -> Result<Track<'a>, CodecError> {
    let mut voicing = Voicing::with_capacity(events.len() + 1);
    for (at, ev) in events.into_iter().enumerate() {
        if let Some(&kind) = followed.get(&(index, at)) {
            voicing.reach(ev.delta)?;
            if let Some(kind) = kind {
                voicing.write(kind);
            }
            continue;
        }
        let stepped = step(mapping, filter, ev.kind);
        tally(report, &stepped);
        voicing.push(ev.delta, stepped)?;
    }
    let (track, merged) = voicing.close();
    report.record_merged(merged);
    Ok(track)
}

/// `smf` with every note event its track's filter accepts rewritten through `mapping`, the
/// notes nothing plays removed, and the report of what happened to each hit.
pub(crate) fn rewrite<'a>(
    mut smf: Smf<'a>,
    mapping: &Mapping,
    filters: TrackFilters,
) -> Result<(Smf<'a>, Report), CodecError> {
    let mut report = Tally::default();
    let followed = follow(&smf, mapping, &filters)?;
    for (index, (track, filter)) in smf.tracks.iter_mut().zip(filters.iter()).enumerate() {
        let events = (index, std::mem::take(track));
        *track = rewrite_track(events, mapping, filter.own, &followed, &mut report)?;
    }
    let report = report.closed(|note| UnmappedFate::of(mapping.kept(note)));
    Ok((smf, report))
}

#[cfg(test)]
mod tests {
    use midiremap_kit::engine::Catalog;
    use midiremap_mapping::{Mapping, MissingDrums, Overrides, Unrecognized};
    use midly::{
        num::{u14, u4},
        MetaMessage, PitchBend,
    };

    use super::*;
    use crate::midi::{channel_from_wire, note_from_key, note_key};

    fn bytes() -> impl Iterator<Item = u7> + Clone {
        (0..=127).map(u7::from_int_lossy)
    }

    fn every_channel_message() -> Vec<MidiMessage> {
        let pairs = || bytes().flat_map(|a| bytes().map(move |b| (a, b)));
        let notes = pairs().flat_map(|(key, vel)| {
            [
                MidiMessage::NoteOn { key, vel },
                MidiMessage::NoteOff { key, vel },
                MidiMessage::Aftertouch { key, vel },
            ]
        });
        let controllers =
            pairs().map(|(controller, value)| MidiMessage::Controller { controller, value });
        let programs = bytes().map(|program| MidiMessage::ProgramChange { program });
        let pressures = bytes().map(|vel| MidiMessage::ChannelAftertouch { vel });
        let bends = (0..=u14::max_value().as_int()).map(|b| MidiMessage::PitchBend {
            bend: PitchBend(u14::from_int_lossy(b)),
        });
        notes
            .chain(controllers)
            .chain(programs)
            .chain(pressures)
            .chain(bends)
            .collect()
    }

    fn key_of(message: MidiMessage) -> Option<u7> {
        match message {
            MidiMessage::NoteOn { key, .. }
            | MidiMessage::NoteOff { key, .. }
            | MidiMessage::Aftertouch { key, .. } => Some(key),
            MidiMessage::Controller { .. }
            | MidiMessage::ProgramChange { .. }
            | MidiMessage::ChannelAftertouch { .. }
            | MidiMessage::PitchBend { .. } => None,
        }
    }

    fn with_key(message: MidiMessage, to: u7) -> MidiMessage {
        match message {
            MidiMessage::NoteOn { vel, .. } => MidiMessage::NoteOn { key: to, vel },
            MidiMessage::NoteOff { vel, .. } => MidiMessage::NoteOff { key: to, vel },
            MidiMessage::Aftertouch { vel, .. } => MidiMessage::Aftertouch { key: to, vel },
            other @ (MidiMessage::Controller { .. }
            | MidiMessage::ProgramChange { .. }
            | MidiMessage::ChannelAftertouch { .. }
            | MidiMessage::PitchBend { .. }) => other,
        }
    }

    /// The event a conversion must write for `kind` alone, or `None` when it goes: a note
    /// event on an accepted channel moves to its destination's key or goes when nothing plays
    /// it; every other event stays exactly as it was.
    fn expected<'a>(
        mapping: &Mapping,
        filter: ChannelFilter,
        kind: TrackEventKind<'a>,
    ) -> Option<TrackEventKind<'a>> {
        let TrackEventKind::Midi { channel, message } = kind else {
            return Some(kind);
        };
        match key_of(message).filter(|_| filter.accepts(channel_from_wire(channel))) {
            None => Some(kind),
            Some(key) => mapping
                .destination(note_from_key(key))
                .map(|to| TrackEventKind::Midi {
                    channel,
                    message: with_key(message, note_key(to.note())),
                }),
        }
    }

    /// The report `tally` makes of `stepped` alone.
    fn tallied(mapping: &Mapping, stepped: &Stepped) -> Report {
        let mut report = Tally::default();
        tally(&mut report, stepped);
        report.closed(|note| UnmappedFate::of(mapping.kept(note)))
    }

    /// The report of `kind` alone: a note-on with a velocity is a hit, counted in scope by
    /// where its drum lands, or by its note when the source does not recognize it, and as
    /// untouched outside it.
    fn expected_report(mapping: &Mapping, filter: ChannelFilter, kind: TrackEventKind) -> Report {
        let mut report = Tally::default();
        match kind {
            TrackEventKind::Midi {
                channel,
                message: MidiMessage::NoteOn { key, vel },
            } if vel.as_int() > 0 => {
                let note = note_from_key(key);
                if !filter.accepts(channel_from_wire(channel)) {
                    report.record_untouched();
                } else if let Some(outcome) = mapping.get(note) {
                    report.record(outcome);
                } else {
                    report.record_unmapped(note);
                }
            }
            TrackEventKind::Midi { .. }
            | TrackEventKind::SysEx(_)
            | TrackEventKind::Escape(_)
            | TrackEventKind::Meta(_) => {}
        }
        report.closed(|note| UnmappedFate::of(mapping.kept(note)))
    }

    #[test]
    fn an_event_alone_moves_only_the_key_of_a_note_in_scope_and_leaves_every_other_as_it_was() {
        let catalog = Catalog::shared();
        let (src, tgt) = (
            catalog.get("ggd_invasion").unwrap(),
            catalog.get("general_midi").unwrap(),
        );
        let mappings = [
            Mapping::new(src, tgt, &Overrides::default(), MissingDrums::Nearest),
            Mapping::new(src, tgt, &Overrides::default(), MissingDrums::Drop)
                .with_unrecognized(Unrecognized::Keep),
        ];
        let filters = [
            ChannelFilter::ALL,
            ChannelFilter::NONE,
            ChannelFilter::NONE.with(channel_from_wire(u4::from_int_lossy(9))),
            ChannelFilter::NONE
                .with(channel_from_wire(u4::from_int_lossy(0)))
                .with(channel_from_wire(u4::from_int_lossy(9))),
        ];
        let midi = every_channel_message().into_iter().flat_map(|message| {
            (0..16).map(move |c| TrackEventKind::Midi {
                channel: u4::from_int_lossy(c),
                message,
            })
        });
        let meta = [
            TrackEventKind::Meta(MetaMessage::EndOfTrack),
            TrackEventKind::Meta(MetaMessage::Tempo(midly::num::u24::from_int_lossy(500_000))),
            TrackEventKind::SysEx(&[0x7e, 0x7f, 0x09, 0x01, 0xf7]),
        ];
        let events: Vec<TrackEventKind> = midi.chain(meta).collect();
        let mut checked = 0usize;
        for mapping in &mappings {
            for &filter in &filters {
                for &kind in &events {
                    let stepped = step(mapping, filter, kind);
                    assert_eq!(
                        Voicing::default().voiced(stepped),
                        expected(mapping, filter, kind),
                        "{kind:?} under {filter:?}"
                    );
                    assert_eq!(
                        tallied(mapping, &stepped),
                        expected_report(mapping, filter, kind),
                        "{kind:?} under {filter:?}"
                    );
                    checked += 1;
                }
            }
        }
        assert_eq!(events.len(), 16 * 82_176 + 3);
        assert_eq!(checked, 8 * events.len());
    }
}
