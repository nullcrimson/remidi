mod report;
mod rewrite;

use midiremap_mapping::Mapping;
use serde::Serialize;

pub use self::report::{FallbackTally, Loss, Report, Unmapped, UnmappedFate};
use self::rewrite::rewrite;
use crate::{
    inspect::{summaries, PartSummary},
    midi::{self, Damage},
    parts::{choose, AskReason, Choice, ConvertError, Known, Part, PartIndex, Selection},
};

/// A converted file, what happened to its notes, and what the file had lost before it was read.
#[derive(Serialize)]
#[cfg_attr(
    feature = "ts",
    derive(tsify::Tsify),
    tsify(missing_as_null, hashmap_as_object)
)]
pub struct Converted {
    #[serde(with = "serde_bytes")]
    #[cfg_attr(feature = "ts", tsify(type = "Uint8Array<ArrayBuffer>"))]
    pub bytes: Vec<u8>,
    pub report: Report,
    pub damage: Vec<Damage>,
    /// The parts with hits the conversion rewrote.
    pub picked: Vec<Part>,
    /// The parts `Auto` left as they are beside channel-10 hits in their track, played as the
    /// source: likely drums too, offered to the user.
    pub offers: Vec<PartSummary>,
}

/// What a conversion did: converted the file, or converted nothing and asks which parts are
/// the drums.
#[derive(Serialize)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
#[cfg_attr(
    feature = "ts",
    derive(tsify::Tsify),
    tsify(missing_as_null, hashmap_as_object)
)]
pub enum Conversion {
    Done(Converted),
    /// Several parts have hits and, for the reason `why`, only the user can tell which are
    /// the drums; `parts` lists every one, played as the source.
    Ask {
        parts: Vec<PartSummary>,
        why: AskReason,
        damage: Vec<Damage>,
    },
}

/// Converts a standard MIDI file through `mapping`, rewriting what `selection` selects; a
/// picked part the file has no hit in is an error.
pub fn convert(
    midi: &[u8],
    mapping: &Mapping,
    selection: &Selection,
) -> Result<Conversion, ConvertError> {
    let (smf, damage) = midi::parse(midi)?.into_parts();
    let index = PartIndex::of(&smf);
    let known = Known::Mapping(mapping);
    let (filters, picked, offers) = match choose(&index, selection, known) {
        Err(missing) => return Err(ConvertError::NoSuchPart(missing)),
        Ok(Choice::Ask { why }) => {
            return Ok(Conversion::Ask {
                parts: summaries(&index, known, |_| true),
                why,
                damage,
            })
        }
        Ok(Choice::Convert {
            filters,
            picked,
            offers,
        }) => (filters, picked, offers),
    };
    let offers = summaries(&index, known, |part| offers.contains(&part));
    let (smf, report) = rewrite(smf, mapping, filters)?;
    let bytes = midi::write(&smf)?;
    Ok(Conversion::Done(Converted {
        bytes,
        report,
        damage,
        picked: picked.into_iter().collect(),
        offers,
    }))
}

#[cfg(test)]
pub(crate) mod tests {
    use std::collections::BTreeMap;

    use midiremap_kit::{canon::k, engine::Catalog};
    use midiremap_mapping::{MissingDrums, Overrides, Unrecognized};
    use midiremap_note::n;
    use midiremap_testkit::{choke, drums, events, hit_keys, off, on, tracks, DRUMS};
    use midly::{num::u7, MidiMessage};

    use super::*;
    use crate::parts::ChannelScope;

    /// The converted file of a conversion that did not ask.
    pub(crate) fn done(conversion: Conversion) -> Converted {
        match conversion {
            Conversion::Done(converted) => converted,
            Conversion::Ask { .. } => panic!("the conversion asked which parts are the drums"),
        }
    }

    fn convert_ids(mid: &[u8], src_id: &str, tgt_id: &str) -> Converted {
        convert_ids_with(mid, src_id, tgt_id, MissingDrums::Nearest)
    }

    fn convert_ids_with(
        mid: &[u8],
        src_id: &str,
        tgt_id: &str,
        missing: MissingDrums,
    ) -> Converted {
        let b = Catalog::builtin();
        let src = b.get(src_id).unwrap();
        let tgt = b.get(tgt_id).unwrap();
        convert(
            mid,
            &Mapping::new(src, tgt, &Overrides::default(), missing),
            &ChannelScope::Auto.into(),
        )
        .map(done)
        .unwrap()
    }

    fn convert_edited(mid: &[u8], overrides: &str) -> Converted {
        let b = Catalog::builtin();
        let src = b.get("ggd_invasion").unwrap();
        let tgt = b.get("ezdrummer").unwrap();
        let overrides: Overrides = serde_json::from_str(overrides).unwrap();
        convert(
            mid,
            &Mapping::new(src, tgt, &overrides, MissingDrums::Nearest),
            &ChannelScope::Auto.into(),
        )
        .map(done)
        .unwrap()
    }

    fn drop_a_swapped_china() -> Converted {
        convert_ids_with(
            &drums(&[(0, on(24)), (10, off(24)), (0, on(65)), (48, off(65))]),
            "ggd_invasion",
            "ezdrummer",
            MissingDrums::Drop,
        )
    }

    #[test]
    fn drop_leaves_a_swapped_china_out_of_the_output() {
        let out = drop_a_swapped_china();
        assert_eq!(hit_keys(&out.bytes), vec![36]);
    }

    #[test]
    fn drop_reports_the_swapped_china_as_dropped() {
        let out = drop_a_swapped_china();
        let china = k("china.1.hit");
        assert_eq!(out.report.dropped, BTreeMap::from([(china, 1)]));
    }

    #[test]
    fn drop_uses_no_fallback_for_a_swapped_china() {
        let out = drop_a_swapped_china();
        assert!(out.report.fallback_used.is_empty());
    }

    #[test]
    fn drop_counts_only_the_kept_note_as_converted() {
        let out = drop_a_swapped_china();
        assert_eq!(out.report.converted, 1);
    }

    #[test]
    fn lr_kicks_collide_to_one_note() {
        let out = convert_ids(
            &drums(&[(0, on(23)), (10, off(23)), (0, on(24)), (10, off(24))]),
            "ggd_invasion",
            "ezdrummer",
        );
        assert_eq!(hit_keys(&out.bytes), vec![36, 36]);
    }

    fn hit(key: u8, vel: u8) -> MidiMessage {
        MidiMessage::NoteOn {
            key: u7::from_int_lossy(key),
            vel: u7::from_int_lossy(vel),
        }
    }

    fn convert_kept(mid: &[u8], src_id: &str, tgt_id: &str) -> Converted {
        let b = Catalog::builtin();
        let mapping = Mapping::new(
            b.get(src_id).unwrap(),
            b.get(tgt_id).unwrap(),
            &Overrides::default(),
            MissingDrums::Nearest,
        )
        .with_unrecognized(Unrecognized::Keep);
        convert(mid, &mapping, &ChannelScope::Auto.into())
            .map(done)
            .unwrap()
    }

    #[test]
    fn an_offered_part_plays_the_drums_its_edited_source_notes_convert_as() {
        let mid = tracks(&[&[(0, DRUMS, on(24)), (0, 1, on(24)), (0, 1, on(99))]]);
        let edits = r#"{"edits":{},"srcEdits":{"24":"snare1.hit","99":null}}"#;
        let offers = convert_edited(&mid, edits).offers;
        let plays = offers[0].plays.as_ref().unwrap();
        let drums: Vec<_> = plays.drums.iter().map(|d| (d.canon, d.hits)).collect();
        assert_eq!((drums, plays.unknown), (vec![(k("snare1.hit"), 1)], 1));
    }

    #[test]
    fn two_kicks_at_one_tick_sound_as_one_note_at_the_higher_velocity_until_the_last_ends() {
        let mid = drums(&[
            (0, hit(35, 100)),
            (0, hit(36, 80)),
            (10, off(35)),
            (2, off(36)),
        ]);
        let out = convert_ids(&mid, "general_midi", "ggd_invasion");
        assert_eq!(
            events(&out.bytes, 0),
            [(0, DRUMS, hit(24, 100)), (12, DRUMS, off(24))]
        );
        assert_eq!((out.report.converted, out.report.merged), (2, 1));
    }

    #[test]
    fn a_hit_merges_into_the_newest_note_on_of_its_tick_while_an_older_one_sounds() {
        let mid = drums(&[
            (0, hit(23, 100)),
            (7, hit(23, 60)),
            (0, hit(24, 90)),
            (13, off(23)),
            (5, off(23)),
            (5, off(24)),
        ]);
        let out = convert_ids(&mid, "ggd_invasion", "ezdrummer");
        assert_eq!(
            events(&out.bytes, 0),
            [
                (0, DRUMS, hit(36, 100)),
                (7, DRUMS, hit(36, 90)),
                (18, DRUMS, off(36)),
                (5, DRUMS, off(36)),
            ]
        );
        assert_eq!(out.report.merged, 1);
    }

    #[test]
    fn a_kept_note_and_a_converted_one_on_one_key_at_one_tick_sound_as_one_note() {
        let mid = drums(&[(0, on(24)), (0, on(36)), (10, off(24)), (0, off(36))]);
        let out = convert_kept(&mid, "general_midi", "ggd_invasion");
        assert_eq!(
            events(&out.bytes, 0),
            [(0, DRUMS, on(24)), (10, DRUMS, off(24))]
        );
        let unrecognized: u32 = out.report.unmapped_source.values().map(|u| u.hits).sum();
        assert_eq!(
            (out.report.converted, unrecognized, out.report.merged),
            (1, 1, 1)
        );
    }

    #[test]
    fn a_hit_retriggers_a_key_another_drum_still_sounds_on() {
        let mid = drums(&[(0, on(23)), (60, on(24)), (60, off(23)), (60, off(24))]);
        let out = convert_ids(&mid, "ggd_invasion", "ezdrummer");
        assert_eq!(
            events(&out.bytes, 0),
            [
                (0, DRUMS, on(36)),
                (60, DRUMS, off(36)),
                (0, DRUMS, on(36)),
                (120, DRUMS, off(36)),
            ]
        );
    }

    #[test]
    fn a_hit_written_before_the_release_of_the_last_one_at_its_tick_retriggers_the_key() {
        let mid = drums(&[(0, on(23)), (120, on(24)), (0, off(23)), (120, off(24))]);
        let out = convert_ids(&mid, "ggd_invasion", "ezdrummer");
        assert_eq!(
            events(&out.bytes, 0),
            [
                (0, DRUMS, on(36)),
                (120, DRUMS, off(36)),
                (0, DRUMS, on(36)),
                (120, DRUMS, off(36)),
            ]
        );
    }

    #[test]
    fn a_hit_after_the_release_of_the_last_one_at_its_tick_is_written_as_it_was() {
        let mid = drums(&[(0, on(23)), (120, off(23)), (0, on(24)), (120, off(24))]);
        let out = convert_ids(&mid, "ggd_invasion", "ezdrummer");
        assert_eq!(
            events(&out.bytes, 0),
            [
                (0, DRUMS, on(36)),
                (120, DRUMS, off(36)),
                (0, DRUMS, on(36)),
                (120, DRUMS, off(36)),
            ]
        );
    }

    #[test]
    fn a_note_overlapping_itself_is_written_as_it_was() {
        let mid = drums(&[(0, on(36)), (10, on(36)), (10, off(36)), (10, off(36))]);
        let out = convert_ids(&mid, "general_midi", "ggd_invasion");
        assert_eq!(
            events(&out.bytes, 0),
            [
                (0, DRUMS, on(24)),
                (10, DRUMS, on(24)),
                (10, DRUMS, off(24)),
                (10, DRUMS, off(24)),
            ]
        );
    }

    #[test]
    fn a_retrigger_releases_each_note_on_still_open_and_their_releases_go() {
        let mid = drums(&[
            (0, on(23)),
            (5, on(23)),
            (2, on(24)),
            (13, off(23)),
            (5, off(23)),
            (5, off(24)),
        ]);
        let out = convert_ids(&mid, "ggd_invasion", "ezdrummer");
        assert_eq!(
            events(&out.bytes, 0),
            [
                (0, DRUMS, on(36)),
                (5, DRUMS, on(36)),
                (2, DRUMS, off(36)),
                (0, DRUMS, off(36)),
                (0, DRUMS, on(36)),
                (23, DRUMS, off(36)),
            ]
        );
    }

    #[test]
    fn a_choke_of_a_cymbal_another_retriggered_goes_so_the_other_rings() {
        let mid = drums(&[
            (0, on(52)),
            (60, on(99)),
            (30, choke(52)),
            (30, off(52)),
            (80, off(99)),
        ]);
        let out = convert_edited(&mid, r#"{"edits":{},"srcEdits":{"99":"crash.1.hit"}}"#);
        assert_eq!(
            events(&out.bytes, 0),
            [
                (0, DRUMS, on(49)),
                (60, DRUMS, off(49)),
                (0, DRUMS, on(49)),
                (140, DRUMS, off(49)),
            ]
        );
    }

    #[test]
    fn a_release_ends_the_oldest_hit_of_its_note_though_another_note_took_the_key_since() {
        let mid = drums(&[
            (0, on(23)),
            (10, on(24)),
            (10, on(23)),
            (10, off(23)),
            (10, off(24)),
            (50, off(23)),
        ]);
        assert_eq!(
            events(
                &convert_edited(&mid, r#"{"edits":{},"srcEdits":{}}"#).bytes,
                0
            ),
            [
                (0, DRUMS, on(36)),
                (10, DRUMS, off(36)),
                (0, DRUMS, on(36)),
                (10, DRUMS, off(36)),
                (0, DRUMS, on(36)),
                (70, DRUMS, off(36)),
            ]
        );
    }

    #[test]
    fn a_choke_after_the_release_goes_once_another_cymbal_took_the_key() {
        let edits = r#"{"edits":{},"srcEdits":{"99":"crash.1.hit"}}"#;
        let alone = drums(&[(0, on(52)), (10, off(52)), (80, choke(52))]);
        assert_eq!(
            events(&convert_edited(&alone, edits).bytes, 0),
            [
                (0, DRUMS, on(49)),
                (10, DRUMS, off(49)),
                (80, DRUMS, choke(49)),
            ]
        );
        let taken = drums(&[
            (0, on(52)),
            (10, off(52)),
            (50, on(99)),
            (30, choke(52)),
            (30, choke(99)),
            (10, off(99)),
        ]);
        assert_eq!(
            events(&convert_edited(&taken, edits).bytes, 0),
            [
                (0, DRUMS, on(49)),
                (10, DRUMS, off(49)),
                (50, DRUMS, on(49)),
                (60, DRUMS, choke(49)),
                (10, DRUMS, off(49)),
            ]
        );
    }

    #[test]
    fn a_choke_of_one_of_two_cymbals_struck_together_is_kept_while_its_note_is_held() {
        let mid = drums(&[
            (0, on(52)),
            (0, on(99)),
            (30, choke(52)),
            (30, off(52)),
            (0, off(99)),
        ]);
        let out = convert_edited(&mid, r#"{"edits":{},"srcEdits":{"99":"crash.1.hit"}}"#);
        assert_eq!(
            events(&out.bytes, 0),
            [
                (0, DRUMS, on(49)),
                (30, DRUMS, choke(49)),
                (30, DRUMS, off(49)),
            ]
        );
    }

    #[test]
    fn a_release_without_a_hit_moves_with_the_mapping() {
        let b = Catalog::builtin();
        let mapping = Mapping::new(
            b.get("ggd_invasion").unwrap(),
            b.get("ezdrummer").unwrap(),
            &Overrides::default(),
            MissingDrums::Nearest,
        );
        let out = convert(&drums(&[(0, off(24))]), &mapping, &ChannelScope::All.into())
            .map(done)
            .unwrap();
        assert_eq!(events(&out.bytes, 0), [(0, DRUMS, off(36))]);
    }

    fn convert_china_one() -> Converted {
        convert_ids(
            &drums(&[(0, on(65)), (48, off(65))]),
            "ggd_invasion",
            "ezdrummer",
        )
    }

    #[test]
    fn china1_falls_back_to_crash() {
        let out = convert_china_one();
        assert_eq!(hit_keys(&out.bytes), vec![49]);
    }

    #[test]
    fn china1_fallback_is_reported() {
        let out = convert_china_one();
        assert_eq!(
            out.report.fallback_used,
            BTreeMap::from([(
                k("china.1.hit"),
                FallbackTally {
                    stand_in: k("crash.1.hit"),
                    note: n(49),
                    count: 1
                }
            )])
        );
    }

    fn convert_unmapped_note() -> Converted {
        convert_ids(
            &drums(&[(0, on(99)), (48, off(99))]),
            "ggd_invasion",
            "ezdrummer",
        )
    }

    #[test]
    fn unmapped_note_is_dropped() {
        let out = convert_unmapped_note();
        assert!(hit_keys(&out.bytes).is_empty());
    }

    #[test]
    fn unmapped_note_is_reported() {
        let out = convert_unmapped_note();
        assert_eq!(
            out.report.unmapped_source,
            BTreeMap::from([(n(99), unmapped(1, UnmappedFate::Removed))])
        );
    }

    fn unmapped(hits: u32, fate: UnmappedFate) -> Unmapped {
        Unmapped { hits, fate }
    }

    fn convert_unrecognized(mid: &[u8], unrecognized: Unrecognized) -> Converted {
        let b = Catalog::builtin();
        let mapping = Mapping::new(
            b.get("ggd_invasion").unwrap(),
            b.get("ezdrummer").unwrap(),
            &Overrides::default(),
            MissingDrums::Nearest,
        )
        .with_unrecognized(unrecognized);
        convert(mid, &mapping, &ChannelScope::Auto.into())
            .map(done)
            .unwrap()
    }

    fn kick_and_unrecognized() -> Vec<u8> {
        drums(&[(0, on(24)), (10, off(24)), (30, on(99)), (48, off(99))])
    }

    fn end_of_track_tick(bytes: &[u8]) -> Option<u32> {
        let smf = midly::Smf::parse(bytes).unwrap();
        let track = &smf.tracks[0];
        let tick = track.iter().map(|ev| ev.delta.as_int()).sum();
        let closed = track.last().is_some_and(|ev| {
            ev.kind == midly::TrackEventKind::Meta(midly::MetaMessage::EndOfTrack)
        });
        closed.then_some(tick)
    }

    #[test]
    fn a_cut_track_is_written_closed_at_the_tick_of_its_last_event_read() {
        let whole = kick_and_unrecognized();
        let cut = &whole[..whole.len() - 4];
        let out = convert_unrecognized(cut, Unrecognized::Remove);
        assert_eq!(out.damage.len(), 1);
        assert_eq!(hit_keys(&out.bytes), vec![36]);
        assert_eq!(end_of_track_tick(&out.bytes), Some(10 + 30 + 48));
    }

    #[test]
    fn keep_writes_a_file_of_unrecognized_notes_out_byte_for_byte() {
        let mid = drums(&[(0, on(99)), (48, off(99)), (12, on(100)), (6, off(100))]);
        let out = convert_unrecognized(&mid, Unrecognized::Keep);
        assert_eq!(out.bytes, mid);
    }

    #[test]
    fn keep_leaves_an_unrecognized_note_as_it_was_among_converted_ones() {
        let out = convert_unrecognized(&kick_and_unrecognized(), Unrecognized::Keep);
        let input = events(&kick_and_unrecognized(), 0);
        assert_eq!(events(&out.bytes, 0)[2..], input[2..]);
    }

    #[test]
    fn keep_still_converts_the_recognized_notes() {
        let out = convert_unrecognized(&kick_and_unrecognized(), Unrecognized::Keep);
        assert_eq!(hit_keys(&out.bytes), vec![36, 99]);
    }

    #[test]
    fn remove_leaves_an_unrecognized_note_out() {
        let out = convert_unrecognized(&kick_and_unrecognized(), Unrecognized::Remove);
        assert_eq!(hit_keys(&out.bytes), vec![36]);
    }

    #[test]
    fn a_kept_note_on_a_target_drum_is_reported_onto_that_drum() {
        let out = convert_unrecognized(&kick_and_unrecognized(), Unrecognized::Keep);
        assert_eq!(
            out.report.unmapped_source,
            BTreeMap::from([(
                n(99),
                unmapped(1, UnmappedFate::KeptOnto(k("crash.4.mute")))
            )])
        );
    }

    #[test]
    fn a_kept_note_on_a_free_number_is_reported_kept_free() {
        let mid = drums(&[(0, on(5)), (48, off(5))]);
        let out = convert_unrecognized(&mid, Unrecognized::Keep);
        assert_eq!(
            out.report.unmapped_source,
            BTreeMap::from([(n(5), unmapped(1, UnmappedFate::KeptFree))])
        );
    }

    #[test]
    fn cc_events_pass_through_untouched() {
        let cc = MidiMessage::Controller {
            controller: u7::from_int_lossy(4),
            value: u7::from_int_lossy(77),
        };
        let out = convert_ids(
            &drums(&[(0, cc), (0, on(24)), (48, off(24))]),
            "ggd_invasion",
            "ezdrummer",
        );
        let found = events(&out.bytes, 0).iter().any(|e| e.2 == cc);
        assert!(found, "CC event must survive untouched");
    }

    #[test]
    fn dropped_note_delta_folds_into_next_kept() {
        let out = convert_ids(
            &drums(&[
                (0, on(24)),
                (100, off(24)),
                (50, on(99)),
                (10, off(99)),
                (200, on(26)),
            ]),
            "ggd_invasion",
            "ezdrummer",
        );
        let acc: Vec<(u8, u32)> = events(&out.bytes, 0)
            .into_iter()
            .filter_map(|(delta, _, message)| match message {
                MidiMessage::NoteOn { key, vel } if vel.as_int() > 0 => Some((key.as_int(), delta)),
                _ => None,
            })
            .collect();
        assert_eq!(acc, vec![(36, 0), (38, 260)]);
    }

    #[test]
    fn tgt_override_changes_output_note() {
        let mid = drums(&[(0, on(24)), (48, off(24))]);
        let out = convert_edited(&mid, r#"{"edits":{"kick.main":35},"srcEdits":{}}"#);
        assert_eq!(hit_keys(&out.bytes), vec![35]);
    }

    #[test]
    fn src_override_rescues_unmapped_note_into_the_output() {
        let mid = drums(&[(0, on(99)), (48, off(99))]);
        let out = convert_edited(&mid, r#"{"edits":{},"srcEdits":{"99":"kick.main"}}"#);
        assert_eq!(hit_keys(&out.bytes), vec![36]);
    }

    #[test]
    fn src_override_takes_the_rescued_note_off_the_unmapped_list() {
        let mid = drums(&[(0, on(99)), (48, off(99))]);
        let out = convert_edited(&mid, r#"{"edits":{},"srcEdits":{"99":"kick.main"}}"#);
        assert!(out.report.unmapped_source.is_empty());
    }

    #[test]
    fn src_override_reassigns_mapped_note() {
        let mid = drums(&[(0, on(24)), (48, off(24))]);
        let out = convert_edited(&mid, r#"{"edits":{},"srcEdits":{"24":"snare1.hit"}}"#);
        assert_eq!(hit_keys(&out.bytes), vec![38]);
    }

    #[test]
    fn round_trip_stable_on_primary_subset() {
        let notes = [24u8, 26, 30, 33, 45];
        let mut events = Vec::new();
        for (i, n) in notes.iter().enumerate() {
            events.push((if i == 0 { 0 } else { 10 }, on(*n)));
            events.push((10, off(*n)));
        }
        let fwd = convert_ids(&drums(&events), "ggd_invasion", "ezdrummer");
        let back = convert_ids(&fwd.bytes, "ezdrummer", "ggd_invasion");
        assert_eq!(hit_keys(&back.bytes), notes.to_vec());
    }
}
