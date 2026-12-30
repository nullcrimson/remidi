use midiremap_convert::{
    convert, AskReason, ChannelScope, CodecError, Conversion, ConvertError, Converted, Part, Parts,
    Selection,
};
use midiremap_kit::engine::{Catalog, EngineId};
use midiremap_mapping::{Mapping, MissingDrums, Overrides, Unrecognized};
use midiremap_testkit::{cc, choke, events, off, on, silent_on, tracks, Ev, DRUMS};
use midly::num::u28;

pub mod support;

const BASS: u8 = 1;

fn ggd_to_ezd(midi: &[u8], selection: impl Into<Selection>) -> Result<Converted, ConvertError> {
    let b = Catalog::builtin();
    let (src, tgt) = (b.get("ggd_invasion").unwrap(), b.get("ezdrummer").unwrap());
    convert(
        midi,
        &Mapping::new(src, tgt, &Overrides::default(), MissingDrums::Nearest),
        &selection.into(),
    )
    .map(support::done)
}

fn ggd_to_ezd_auto(midi: &[u8]) -> Conversion {
    let b = Catalog::builtin();
    let (src, tgt) = (b.get("ggd_invasion").unwrap(), b.get("ezdrummer").unwrap());
    convert(
        midi,
        &Mapping::new(src, tgt, &Overrides::default(), MissingDrums::Nearest),
        &ChannelScope::Auto.into(),
    )
    .unwrap()
}

fn listed<'p>(parts: impl IntoIterator<Item = &'p Part>) -> Vec<String> {
    parts.into_iter().map(ToString::to_string).collect()
}

fn bass_track() -> Vec<Ev> {
    vec![
        (0, BASS, on(24)),
        (0, BASS, on(99)),
        (0, BASS, cc()),
        (0, BASS, choke(24)),
        (10, BASS, off(24)),
        (0, BASS, off(99)),
    ]
}

fn drum_track_beside_a_bass_track() -> Vec<u8> {
    tracks(&[&[(0, DRUMS, on(24)), (10, DRUMS, off(24))], &bass_track()])
}

#[test]
fn auto_converts_the_track_with_channel_10_hits() {
    let midi = drum_track_beside_a_bass_track();
    let out = ggd_to_ezd(&midi, ChannelScope::Auto).unwrap();
    assert_eq!(
        events(&out.bytes, 0),
        vec![(0, DRUMS, on(36)), (10, DRUMS, off(36))]
    );
}

#[test]
fn auto_leaves_tracks_without_channel_10_hits_untouched() {
    let midi = drum_track_beside_a_bass_track();
    let out = ggd_to_ezd(&midi, ChannelScope::Auto).unwrap();
    assert_eq!(events(&out.bytes, 1), bass_track());
}

/// A hit in one track, its choke and its release in another, as some programs split a drum part.
fn split(channel: u8) -> Vec<u8> {
    tracks(&[
        &[(0, channel, on(24)), (96, channel, silent_on(24))],
        &[(12, channel, choke(24)), (12, channel, off(24))],
    ])
}

#[test]
fn auto_moves_the_releases_and_chokes_of_a_hit_in_another_track() {
    let out = ggd_to_ezd(&split(DRUMS), ChannelScope::Auto).unwrap();
    assert_eq!(
        events(&out.bytes, 1),
        [(12, DRUMS, choke(36)), (12, DRUMS, off(36))]
    );
    let out = ggd_to_ezd(&split(BASS), ChannelScope::Auto).unwrap();
    assert_eq!(
        events(&out.bytes, 1),
        [(12, BASS, choke(36)), (12, BASS, off(36))]
    );
}

/// 52 and 65 both land on 49: 65 strikes it at 60, over the 52 of tick 0.
#[test]
fn a_release_in_another_track_ends_its_own_hit_and_no_newer_one() {
    let struck_over = [
        (0, DRUMS, on(52)),
        (60, DRUMS, on(65)),
        (70, DRUMS, off(65)),
    ];
    let elsewhere = |ev: Ev| {
        let out = ggd_to_ezd(&tracks(&[&struck_over, &[ev]]), ChannelScope::Auto).unwrap();
        events(&out.bytes, 1)
    };
    assert_eq!(elsewhere((30, DRUMS, off(52))), [(30, DRUMS, off(49))]);
    assert_eq!(elsewhere((90, DRUMS, off(52))), []);
    assert_eq!(elsewhere((90, DRUMS, choke(52))), []);
    assert_eq!(elsewhere((90, DRUMS, choke(65))), [(90, DRUMS, choke(49))]);
    // Nothing of 65 sounds any more: as it was, it ends nothing.
    assert_eq!(elsewhere((200, DRUMS, off(65))), [(200, DRUMS, off(65))]);
}

/// A player takes what falls on one tick track by track.
#[test]
fn a_release_on_the_tick_of_a_newer_hit_is_written_when_its_track_comes_first() {
    let hits = [
        (0, DRUMS, on(52)),
        (60, DRUMS, on(65)),
        (70, DRUMS, off(65)),
    ];
    let release = [(60, DRUMS, off(52))];
    let first = ggd_to_ezd(&tracks(&[&release, &hits]), ChannelScope::Auto).unwrap();
    assert_eq!(events(&first.bytes, 0), [(60, DRUMS, off(49))]);
    let last = ggd_to_ezd(&tracks(&[&hits, &release]), ChannelScope::Auto).unwrap();
    assert_eq!(events(&last.bytes, 1), []);
}

/// 52 rings in the first track after its release, till the 65 of the second strikes their 49.
#[test]
fn a_choke_in_another_track_leaves_a_newer_cymbal_of_a_third_alone() {
    let old = [(0, DRUMS, on(52)), (10, DRUMS, off(52))];
    let new = [(60, DRUMS, on(65)), (70, DRUMS, off(65))];
    let elsewhere = |ev: Ev| {
        let out = ggd_to_ezd(&tracks(&[&old, &new, &[ev]]), ChannelScope::Auto).unwrap();
        events(&out.bytes, 2)
    };
    assert_eq!(elsewhere((30, DRUMS, choke(52))), [(30, DRUMS, choke(49))]);
    assert_eq!(elsewhere((90, DRUMS, choke(52))), []);
    assert_eq!(elsewhere((90, DRUMS, choke(65))), [(90, DRUMS, choke(49))]);
}

#[test]
fn a_release_in_another_track_ends_no_newer_hit_of_a_third() {
    let old = [(0, DRUMS, on(52))];
    let new = [(60, DRUMS, on(65)), (70, DRUMS, off(65))];
    let release = |tick| {
        let midi = tracks(&[&old, &new, &[(tick, DRUMS, off(52))]]);
        let out = ggd_to_ezd(&midi, ChannelScope::Auto).unwrap();
        events(&out.bytes, 2)
    };
    assert_eq!(release(90), []);
    // The newer one has ended: without this release the older would never.
    assert_eq!(release(160), [(160, DRUMS, off(49))]);
}

#[test]
fn a_release_in_another_track_ends_hits_struck_together_with_the_last_of_them() {
    let (one, two) = ([(0, DRUMS, on(52))], [(0, DRUMS, on(65))]);
    let releases = [(30, DRUMS, off(65)), (30, DRUMS, off(52))];
    let out = ggd_to_ezd(&tracks(&[&one, &two, &releases]), ChannelScope::Auto).unwrap();
    assert_eq!(events(&out.bytes, 2), [(60, DRUMS, off(49))]);
}

/// 35 and 36 of General MIDI are both the kick on 36 of EZdrummer.
#[test]
fn a_release_in_another_track_stays_when_its_note_keeps_its_number() {
    let catalog = Catalog::builtin();
    let (src, tgt) = (
        catalog.get("general_midi").unwrap(),
        catalog.get("ezdrummer").unwrap(),
    );
    let mapping = Mapping::new(src, tgt, &Overrides::default(), MissingDrums::Nearest);
    let old = [(0, DRUMS, on(36))];
    let new = [(60, DRUMS, on(35)), (70, DRUMS, off(35))];
    for release in [(90, DRUMS, off(36)), (160, DRUMS, off(36))] {
        let midi = tracks(&[&old, &new, &[release]]);
        let out = convert(&midi, &mapping, &ChannelScope::Auto.into()).map(support::done);
        assert_eq!(events(&out.unwrap().bytes, 2), [release]);
    }
}

#[test]
fn a_picked_part_moves_its_releases_in_other_tracks_unless_they_may_be_another_parts() {
    let out = ggd_to_ezd_parts(&split(BASS), &["1:1"]).unwrap();
    assert_eq!(events(&out.bytes, 1)[1], (12, BASS, off(36)));

    let two = tracks(&[
        &[(0, BASS, on(24))],
        &[(12, BASS, off(24))],
        &[(0, BASS, on(24)), (9, BASS, off(24))],
    ]);
    let out = ggd_to_ezd_parts(&two, &["1:1"]).unwrap();
    assert_eq!(events(&out.bytes, 1), [(12, BASS, off(24))]);
}

#[test]
fn auto_reports_no_unmapped_notes_for_untouched_tracks() {
    let midi = drum_track_beside_a_bass_track();
    let out = ggd_to_ezd(&midi, ChannelScope::Auto).unwrap();
    assert!(out.report.unmapped_source.is_empty());
}

#[test]
fn auto_converts_channel_10_and_offers_the_other_channel_of_its_track() {
    let midi = tracks(&[&[(0, DRUMS, on(24)), (0, BASS, on(24)), (0, BASS, choke(24))]]);
    let out = ggd_to_ezd(&midi, ChannelScope::Auto).unwrap();
    assert_eq!(
        events(&out.bytes, 0),
        vec![(0, DRUMS, on(36)), (0, BASS, on(24)), (0, BASS, choke(24))]
    );
    assert_eq!(listed(out.offers.iter().map(|o| &o.part)), ["1:1"]);
    assert_eq!(out.report.untouched, 1);
}

#[test]
fn a_mjod_shaped_track_converts_channel_10_and_offers_channel_1() {
    let midi = tracks(&[&[
        (0, DRUMS, on(24)),
        (10, DRUMS, on(24)),
        (10, DRUMS, on(24)),
        (10, BASS, on(24)),
        (10, BASS, on(24)),
    ]]);
    let auto = ggd_to_ezd(&midi, ChannelScope::Auto).unwrap();
    assert_eq!((auto.report.converted, auto.report.untouched), (3, 2));
    assert_eq!(listed(&auto.picked), ["1:10"]);
    assert_eq!(listed(auto.offers.iter().map(|o| &o.part)), ["1:1"]);
}

#[test]
fn auto_asks_when_several_parts_have_hits_and_none_on_channel_10() {
    let midi = tracks(&[
        &[(0, DRUMS, silent_on(24)), (0, BASS, on(24))],
        &[(0, BASS, on(24))],
    ]);
    let Conversion::Ask { parts, .. } = ggd_to_ezd_auto(&midi) else {
        panic!("converted without asking");
    };
    assert_eq!(listed(parts.iter().map(|p| &p.part)), ["1:1", "2:1"]);
}

#[test]
fn auto_converts_the_one_part_of_a_file_without_channel_10() {
    let midi = tracks(&[&[(0, BASS, on(24)), (10, BASS, off(24))]]);
    let out = ggd_to_ezd(&midi, ChannelScope::Auto).unwrap();
    assert_eq!(
        events(&out.bytes, 0),
        vec![(0, BASS, on(36)), (10, BASS, off(36))]
    );
}

#[test]
fn auto_asks_about_drums_split_over_tracks_on_one_channel() {
    let midi = tracks(&[
        &[(0, BASS, on(24))],
        &[(0, BASS, on(38))],
        &[(0, BASS, on(42))],
    ]);
    let Conversion::Ask { parts, .. } = ggd_to_ezd_auto(&midi) else {
        panic!("converted without asking");
    };
    assert_eq!(listed(parts.iter().map(|p| &p.part)), ["1:1", "2:1", "3:1"]);
}

#[test]
fn all_converts_every_channel_of_every_track() {
    let midi = tracks(&[&[(0, DRUMS, on(24))], &[(0, BASS, on(24))]]);
    let out = ggd_to_ezd(&midi, ChannelScope::All).unwrap();
    assert_eq!(events(&out.bytes, 0), vec![(0, DRUMS, on(36))]);
    assert_eq!(events(&out.bytes, 1), vec![(0, BASS, on(36))]);
}

#[test]
fn only_converts_the_named_channel() {
    let midi = tracks(&[&[(0, DRUMS, on(24)), (0, BASS, on(24))]]);
    let out = ggd_to_ezd(&midi, "1".parse::<ChannelScope>().unwrap()).unwrap();
    assert_eq!(
        events(&out.bytes, 0),
        vec![(0, DRUMS, on(24)), (0, BASS, on(36))]
    );
}

#[test]
fn choke_aftertouch_follows_its_note() {
    let midi = tracks(&[&[
        (0, DRUMS, on(24)),
        (5, DRUMS, choke(24)),
        (5, DRUMS, off(24)),
    ]]);
    let out = ggd_to_ezd(&midi, ChannelScope::Auto).unwrap();
    assert_eq!(
        events(&out.bytes, 0),
        vec![
            (0, DRUMS, on(36)),
            (5, DRUMS, choke(36)),
            (5, DRUMS, off(36))
        ]
    );
}

#[test]
fn choke_on_a_removed_note_is_removed_and_its_delta_folds_forward() {
    let midi = tracks(&[&[
        (0, DRUMS, on(24)),
        (10, DRUMS, choke(99)),
        (5, DRUMS, off(24)),
    ]]);
    let out = ggd_to_ezd(&midi, ChannelScope::Auto).unwrap();
    assert_eq!(
        events(&out.bytes, 0),
        vec![(0, DRUMS, on(36)), (15, DRUMS, off(36))]
    );
}

#[test]
fn choke_on_a_removed_note_is_not_reported_as_unmapped() {
    let midi = tracks(&[&[
        (0, DRUMS, on(24)),
        (10, DRUMS, choke(99)),
        (5, DRUMS, off(24)),
    ]]);
    let out = ggd_to_ezd(&midi, ChannelScope::Auto).unwrap();
    assert!(
        out.report.unmapped_source.is_empty(),
        "aftertouch is not a hit"
    );
}

#[test]
fn a_folded_gap_past_the_delta_range_is_an_error() {
    let max = u28::max_value().as_int();
    let midi = tracks(&[&[
        (0, DRUMS, on(24)),
        (max, DRUMS, on(99)),
        (5, DRUMS, on(99)),
        (1, DRUMS, off(24)),
    ]]);
    assert!(matches!(
        ggd_to_ezd(&midi, ChannelScope::Auto),
        Err(ConvertError::Codec(CodecError::DeltaOverflow))
    ));
}

#[test]
fn a_damaged_file_says_so_when_it_asks_which_parts_are_the_drums() {
    let mut midi = tracks(&[&[(0, 2, on(24))], &[(0, BASS, on(24)), (10, BASS, off(24))]]);
    midi.truncate(midi.len() - 5);
    let Conversion::Ask { parts, damage, .. } = ggd_to_ezd_auto(&midi) else {
        panic!("two parts with hits off channel 10 are asked about");
    };
    assert_eq!(parts.len(), 2);
    assert_eq!(damage.len(), 1);
}

#[test]
fn untouched_counts_hits_in_skipped_tracks() {
    let bass: &[Ev] = &[
        (0, BASS, on(24)),
        (0, BASS, silent_on(24)),
        (0, BASS, choke(24)),
        (0, BASS, off(24)),
        (0, BASS, on(99)),
    ];
    let midi = tracks(&[&[(0, DRUMS, on(24))], bass]);
    assert_eq!(
        ggd_to_ezd(&midi, ChannelScope::Auto)
            .unwrap()
            .report
            .untouched,
        2
    );
}

#[test]
fn untouched_counts_hits_on_rejected_channels() {
    let midi = tracks(&[&[
        (0, DRUMS, on(24)),
        (0, DRUMS, silent_on(24)),
        (0, DRUMS, off(24)),
        (0, BASS, on(24)),
    ]]);
    let out = ggd_to_ezd(&midi, "1".parse::<ChannelScope>().unwrap()).unwrap();
    assert_eq!(out.report.untouched, 1);
}

#[test]
fn nothing_is_untouched_when_every_channel_is_converted() {
    let midi = tracks(&[&[(0, DRUMS, on(24))], &[(0, BASS, on(24))]]);
    let out = ggd_to_ezd(&midi, ChannelScope::All).unwrap();
    assert_eq!(out.report.untouched, 0);
}

#[test]
fn nothing_is_untouched_in_the_serialized_report_when_every_channel_is_converted() {
    let midi = tracks(&[&[(0, DRUMS, on(24))], &[(0, BASS, on(24))]]);
    let out = ggd_to_ezd(&midi, ChannelScope::All).unwrap();
    let json = serde_json::to_value(&out.report).unwrap();
    assert_eq!(json["untouched"], 0);
}

#[test]
fn converted_counts_hits_written_to_the_output_under_auto() {
    let midi = tracks(&[&[
        (0, DRUMS, on(24)),
        (0, DRUMS, silent_on(24)),
        (0, DRUMS, on(99)),
        (0, BASS, on(24)),
    ]]);
    let report = ggd_to_ezd(&midi, ChannelScope::Auto).unwrap().report;
    assert_eq!((report.converted, report.untouched), (1, 1));
}

#[test]
fn converted_counts_nothing_when_the_named_channel_has_no_hits() {
    let midi = tracks(&[&[
        (0, DRUMS, on(24)),
        (0, DRUMS, silent_on(24)),
        (0, DRUMS, on(99)),
        (0, BASS, on(24)),
    ]]);
    assert_eq!(
        ggd_to_ezd(&midi, "2".parse::<ChannelScope>().unwrap())
            .unwrap()
            .report
            .converted,
        0
    );
}

fn parts(items: &[&str]) -> Parts {
    let parts: Vec<Part> = items.iter().map(|p| p.parse().unwrap()).collect();
    Parts::try_from(parts).unwrap()
}

fn ggd_to_ezd_parts(midi: &[u8], picked: &[&str]) -> Result<Converted, ConvertError> {
    ggd_to_ezd(midi, parts(picked))
}

#[test]
fn picked_parts_convert_and_every_other_part_stays_as_it_was() {
    let midi = drum_track_beside_a_bass_track();
    let out = ggd_to_ezd_parts(&midi, &["2:1"]).unwrap();
    assert_eq!(
        events(&out.bytes, 0),
        vec![(0, DRUMS, on(24)), (10, DRUMS, off(24))]
    );
    assert_eq!(events(&out.bytes, 1)[0], (0, BASS, on(36)));
}

#[test]
fn two_channels_picked_in_one_track_both_convert() {
    let midi = tracks(&[&[
        (0, DRUMS, on(24)),
        (0, BASS, on(24)),
        (0, 11, on(24)),
        (10, DRUMS, off(24)),
        (0, BASS, off(24)),
        (0, 11, off(24)),
    ]]);
    let out = ggd_to_ezd_parts(&midi, &["1:10", "1:1"]).unwrap();
    assert_eq!(
        events(&out.bytes, 0)[..3],
        [(0, DRUMS, on(36)), (0, BASS, on(36)), (0, 11, on(24))]
    );
}

fn refused_part(midi: &[u8], picked: &str) -> Option<String> {
    match ggd_to_ezd_parts(midi, &[picked]) {
        Err(ConvertError::NoSuchPart(part)) => Some(part.to_string()),
        Err(ConvertError::Codec(_)) | Ok(_) => None,
    }
}

#[test]
fn a_picked_channel_its_track_lacks_is_refused() {
    let midi = drum_track_beside_a_bass_track();
    assert_eq!(refused_part(&midi, "1:1").as_deref(), Some("1:1"));
}

#[test]
fn a_picked_track_past_the_end_of_the_file_is_refused() {
    let midi = drum_track_beside_a_bass_track();
    assert_eq!(refused_part(&midi, "3:10").as_deref(), Some("3:10"));
}

fn auto_between(midi: &[u8], src: &str, tgt: &str, unrecognized: Unrecognized) -> Conversion {
    let b = Catalog::builtin();
    let mapping = Mapping::new(
        b.get(src).unwrap(),
        b.get(tgt).unwrap(),
        &Overrides::default(),
        MissingDrums::Nearest,
    )
    .with_unrecognized(unrecognized);
    convert(midi, &mapping, &ChannelScope::Auto.into()).unwrap()
}

/// A General MIDI kit on channel 1, and one tambourine on channel 10 in a track of its own.
fn kit_on_channel_1_beside_a_tambourine() -> Vec<u8> {
    let kit: Vec<Ev> = [36, 42, 38, 42]
        .iter()
        .cycle()
        .take(40)
        .map(|&key| (0, BASS, on(key)))
        .collect();
    tracks(&[&kit, &[(0, DRUMS, on(54))]])
}

#[test]
fn auto_asks_with_every_part_when_channel_10_holds_only_drums_the_target_lacks() {
    let midi = kit_on_channel_1_beside_a_tambourine();
    let conversion = auto_between(&midi, "general_midi", "ggd_invasion", Unrecognized::Remove);
    let Conversion::Ask { parts, why, .. } = conversion else {
        panic!("converted without asking");
    };
    assert_eq!(
        (listed(parts.iter().map(|p| &p.part)), why),
        (
            vec!["1:1".to_owned(), "2:10".to_owned()],
            AskReason::ChannelTenUnplayed {
                dropped: 1,
                target: EngineId::from(Catalog::shared().get("ggd_invasion").unwrap())
            }
        )
    );
}

#[test]
fn auto_converts_channel_10_beside_a_kit_when_the_target_plays_it() {
    let midi = kit_on_channel_1_beside_a_tambourine();
    let out = support::done(auto_between(
        &midi,
        "general_midi",
        "ezdrummer",
        Unrecognized::Remove,
    ));
    assert_eq!((out.report.converted, out.report.untouched), (1, 40));
    assert_eq!(listed(&out.picked), ["2:10"]);
}

#[test]
fn auto_converts_a_kit_read_with_a_source_that_knows_none_of_its_notes() {
    let midi = tracks(&[
        &[(0, DRUMS, on(24)), (0, DRUMS, on(26)), (0, DRUMS, on(28))],
        &[(0, BASS, on(40)), (0, BASS, on(43))],
    ]);
    for unrecognized in [Unrecognized::Remove, Unrecognized::Keep] {
        let out = support::done(auto_between(
            &midi,
            "general_midi",
            "ggd_invasion",
            unrecognized,
        ));
        let unknown: u32 = out.report.unmapped_source.values().map(|u| u.hits).sum();
        assert_eq!(
            (listed(&out.picked), unknown, out.report.untouched),
            (vec!["1:10".to_owned()], 3, 2),
            "{unrecognized}"
        );
    }
}
