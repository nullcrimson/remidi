use std::collections::BTreeSet;

use midiremap_kit::engine::{EngineId, EngineMap};
use midiremap_mapping::{Mapping, Outcome};
use serde::Serialize;

use super::{
    part::{Part, PartSet},
    scan::PartIndex,
    selection::{ChannelScope, Selection},
};
use crate::midi::{Channel, ChannelFilter, TrackNo};

/// What a conversion rewrites in one track.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
struct TrackFilter {
    /// The channels it rewrites every note event of.
    own: ChannelFilter,
    /// The channels all of whose hits are rewritten, wherever they are: a release or a choke
    /// here on one of them goes where its hit in another track went.
    follows: ChannelFilter,
}

/// One filter per track of the file it was made for, in track order.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct TrackFilters(Vec<TrackFilter>);

impl TrackFilters {
    fn uniform(index: &PartIndex, own: ChannelFilter) -> Self {
        let follows = ChannelFilter::NONE;
        Self(vec![TrackFilter { own, follows }; index.tracks()])
    }

    /// Accepting in each track of `index`'s file the channels `picked` names in it, every one of
    /// which has hits in the file. A channel with all its parts picked is followed in every track:
    /// where it has no hit, its releases and chokes can only be those of the picked.
    fn of(index: &PartIndex, picked: &PartSet) -> Self {
        let left: BTreeSet<Channel> = index
            .parts()
            .difference(picked)
            .map(|part| part.channel)
            .collect();
        let whole = picked.iter().filter(|part| !left.contains(&part.channel));
        let follows = whole.fold(ChannelFilter::NONE, |f, part| f.with(part.channel));
        let own = ChannelFilter::NONE;
        let mut filters = vec![TrackFilter { own, follows }; index.tracks()];
        for part in picked {
            let filter = &mut filters[part.track.index()];
            filter.own = filter.own.with(part.channel);
        }
        Self(filters)
    }

    /// The channels of which every note event in the track `index` is rewritten.
    pub(crate) fn own(&self, index: usize) -> ChannelFilter {
        self.0[index].own
    }

    /// Whether a release or a choke on `channel` in the track `index` goes where its hit in
    /// another track went.
    pub(crate) fn follows(&self, index: usize, channel: Channel) -> bool {
        let TrackFilter { own, follows } = self.0[index];
        follows.accepts(channel) && !own.accepts(channel)
    }

    /// Whether it accepts `part`, a part with hits in its file.
    fn accepts(&self, part: Part) -> bool {
        self.0[part.track.index()].own.accepts(part.channel)
    }
}

/// What a caller knows of the conversion it asks about: nothing, the source layout, or the
/// whole mapping, whose source it reads.
#[derive(Clone, Copy)]
pub enum Known<'m, 'a> {
    Nothing,
    Source(&'a EngineMap),
    Mapping(&'m Mapping<'a>),
}

/// Why `Auto` asks which parts of a file are the drums.
#[derive(Serialize, Debug, Clone, PartialEq, Eq)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub enum AskReason {
    /// Several parts have hits, none on channel 10.
    NoChannelTen,
    /// Channel 10 has hits on notes the source knows, `target` has no drum for any of them
    /// (`dropped` hits), and other parts have hits.
    ChannelTenUnplayed { dropped: u32, target: EngineId },
}

/// What a selection comes to for one file.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) enum Choice {
    /// Rewrites what `filters` accept, which are the parts with hits in `picked`; leaves
    /// `offers` as they are: parts beside channel-10 hits in their track that nothing says
    /// are drums.
    Convert {
        filters: TrackFilters,
        picked: PartSet,
        offers: PartSet,
    },
    /// Rewrites nothing: for the reason `why` only the user can tell which of the file's parts
    /// are the drums.
    Ask { why: AskReason },
}

/// Why the channel-10 parts `drums` are likely not the drums: they have hits on notes the source
/// knows, and `mapping` drops every one of them.
fn unplayed(index: &PartIndex, drums: &PartSet, mapping: &Mapping) -> Option<AskReason> {
    let mut dropped = 0;
    for outcome in index.notes_in(drums).filter_map(|note| mapping.get(note)) {
        match outcome {
            Outcome::Direct(_) | Outcome::Fallback(_) => return None,
            Outcome::Dropped { .. } => dropped += 1,
        }
    }
    (dropped > 0).then(|| AskReason::ChannelTenUnplayed {
        dropped,
        target: EngineId::from(mapping.target()),
    })
}

/// What `Auto` rewrites in `index`'s file: every channel-10 part when it has one, offering the
/// other parts of their tracks; else its one part with hits; else it asks. It also asks when
/// channel 10 has hits on notes the source knows, the conversion plays none of them, and other
/// parts have hits: the drums are likely elsewhere. Only a `known` mapping can tell that.
pub(crate) fn auto(index: &PartIndex, known: Known) -> Choice {
    let (drums, others): (PartSet, PartSet) = index
        .parts()
        .into_iter()
        .partition(|p| p.channel == Channel::DRUMS);
    if drums.is_empty() && others.len() > 1 {
        return Choice::Ask {
            why: AskReason::NoChannelTen,
        };
    }
    if let (Known::Mapping(mapping), false) = (known, others.is_empty()) {
        if let Some(why) = unplayed(index, &drums, mapping) {
            return Choice::Ask { why };
        }
    }
    let drum_tracks: BTreeSet<TrackNo> = drums.iter().map(|p| p.track).collect();
    let (offers, alone): (PartSet, PartSet) = others
        .into_iter()
        .partition(|p| drum_tracks.contains(&p.track));
    let picked = if drums.is_empty() { alone } else { drums };
    Choice::Convert {
        filters: TrackFilters::of(index, &picked),
        picked,
        offers,
    }
}

/// What `selection` rewrites in `index`'s file, or the picked part the file has no hit in.
pub(crate) fn choose(
    index: &PartIndex,
    selection: &Selection,
    known: Known,
) -> Result<Choice, Part> {
    let present = index.parts();
    let filters = match selection {
        Selection::Scope(ChannelScope::Auto) => return Ok(auto(index, known)),
        Selection::Scope(ChannelScope::All) => TrackFilters::uniform(index, ChannelFilter::ALL),
        Selection::Scope(ChannelScope::Only(channel)) => {
            TrackFilters::uniform(index, ChannelFilter::NONE.with(*channel))
        }
        Selection::Parts(parts) => match parts.iter().find(|p| !present.contains(p)) {
            Some(&missing) => return Err(missing),
            None => TrackFilters::of(index, &parts.iter().copied().collect()),
        },
    };
    let picked = present
        .into_iter()
        .filter(|&p| filters.accepts(p))
        .collect();
    Ok(Choice::Convert {
        filters,
        picked,
        offers: PartSet::new(),
    })
}

#[cfg(test)]
mod tests {
    use std::sync::LazyLock;

    use midiremap_kit::engine::Catalog;
    use midiremap_mapping::{MissingDrums, Overrides};
    use midiremap_testkit::{on, tracks, DRUMS};

    use super::*;
    use crate::{midi, parts::Parts};

    const BASS: u8 = 1;
    const KICK: u8 = 36;
    const TAMBOURINE: u8 = 54;
    const STRANGER: u8 = 99;

    /// General MIDI on Invasion, which plays the kick and has no tambourine; General MIDI has no
    /// note 99.
    static MAPPING: LazyLock<Mapping> = LazyLock::new(|| {
        let catalog = Catalog::shared();
        Mapping::new(
            catalog.get("general_midi").unwrap(),
            catalog.get("ggd_invasion").unwrap(),
            &Overrides::default(),
            MissingDrums::Nearest,
        )
    });

    fn chosen(midi: &[u8], selection: &Selection, known: Known) -> Choice {
        let index = PartIndex::of(midi::parse(midi).unwrap().smf());
        choose(&index, selection, known).unwrap()
    }

    fn auto(midi: &[u8], known: Known) -> Choice {
        chosen(midi, &ChannelScope::Auto.into(), known)
    }

    fn names<'p>(parts: impl IntoIterator<Item = &'p Part>) -> Vec<String> {
        parts.into_iter().map(ToString::to_string).collect()
    }

    fn picked(choice: &Choice) -> Option<Vec<String>> {
        match choice {
            Choice::Convert { picked, .. } => Some(names(picked)),
            Choice::Ask { .. } => None,
        }
    }

    fn kit_beside(drums: &[u8]) -> Vec<u8> {
        let channel_ten: Vec<_> = drums.iter().map(|&key| (0, DRUMS, on(key))).collect();
        tracks(&[&[(0, BASS, on(KICK)), (0, BASS, on(KICK))], &channel_ten])
    }

    #[test]
    fn auto_asks_when_channel_10_plays_none_of_its_known_hits() {
        let choice = auto(
            &kit_beside(&[TAMBOURINE, STRANGER]),
            Known::Mapping(&MAPPING),
        );
        let target = EngineId::from(MAPPING.target());
        assert_eq!(
            choice,
            Choice::Ask {
                why: AskReason::ChannelTenUnplayed { dropped: 1, target }
            }
        );
    }

    #[test]
    fn auto_converts_channel_10_when_it_plays_one_hit() {
        let choice = auto(&kit_beside(&[TAMBOURINE, KICK]), Known::Mapping(&MAPPING));
        assert_eq!(picked(&choice), Some(vec!["2:10".to_owned()]));
    }

    #[test]
    fn auto_converts_channel_10_when_its_hits_are_all_on_notes_the_source_does_not_know() {
        let choice = auto(&kit_beside(&[STRANGER, STRANGER]), Known::Mapping(&MAPPING));
        assert_eq!(picked(&choice), Some(vec!["2:10".to_owned()]));
    }

    #[test]
    fn auto_never_asks_of_a_file_whose_only_parts_are_on_channel_10() {
        let midi = tracks(&[&[(0, DRUMS, on(TAMBOURINE))], &[(0, DRUMS, on(TAMBOURINE))]]);
        let choice = auto(&midi, Known::Mapping(&MAPPING));
        assert_eq!(
            picked(&choice),
            Some(vec!["1:10".to_owned(), "2:10".to_owned()])
        );
    }

    #[test]
    fn auto_without_a_mapping_converts_channel_10_beside_other_parts() {
        let choice = auto(&kit_beside(&[TAMBOURINE]), Known::Nothing);
        assert_eq!(picked(&choice), Some(vec!["2:10".to_owned()]));
    }

    #[test]
    fn auto_without_a_mapping_asks_of_several_parts_without_channel_10() {
        let midi = tracks(&[&[(0, BASS, on(KICK))], &[(0, 2, on(KICK))]]);
        let choice = auto(&midi, Known::Nothing);
        assert!(
            matches!(
                choice,
                Choice::Ask {
                    why: AskReason::NoChannelTen,
                    ..
                }
            ),
            "{choice:?}"
        );
    }

    /// What `selection` picks of a kit beside a tambourine the target lacks.
    fn picked_beside_a_tambourine(selection: impl Into<Selection>) -> Option<Vec<String>> {
        let choice = chosen(
            &kit_beside(&[TAMBOURINE]),
            &selection.into(),
            Known::Mapping(&MAPPING),
        );
        picked(&choice)
    }

    #[test]
    fn all_converts_every_part_whatever_the_target_lacks() {
        assert_eq!(
            picked_beside_a_tambourine(ChannelScope::All),
            Some(vec!["1:1".to_owned(), "2:10".to_owned()])
        );
    }

    #[test]
    fn one_channel_converts_its_parts_whatever_the_target_lacks() {
        assert_eq!(
            picked_beside_a_tambourine("10".parse::<ChannelScope>().unwrap()),
            Some(vec!["2:10".to_owned()])
        );
    }

    #[test]
    fn picked_parts_convert_whatever_the_target_lacks() {
        let parts = Parts::try_from(vec!["1:1".parse::<Part>().unwrap()]).unwrap();
        assert_eq!(
            picked_beside_a_tambourine(parts),
            Some(vec!["1:1".to_owned()])
        );
    }
}
