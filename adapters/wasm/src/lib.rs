use std::{collections::BTreeMap, error::Error};

use midiremap_convert::{
    auto_question as core_auto_question, convert, note_hits, parse_preset,
    sample_file as core_sample_file, source_advice as core_source_advice, Advised, AutoQuestion,
    Conversion, ConvertError, Known, LoadedPreset, Loss, NoteHits, PresetError, PresetName,
    Selection,
};
use midiremap_daw::{rack_file, RackFile};
use midiremap_kit::{
    canon::{Canon, CanonEntry, Family},
    engine::{Catalog, Drum, EngineId, EngineMap},
};
use midiremap_mapping::{Mapping, MissingDrums, Overrides, Unrecognized, VoicePlan};
use midiremap_note::{Note, OctaveBase};
use serde::{de::DeserializeOwned, Deserialize, Serialize};
use serde_bytes::ByteBuf;
use tsify::{Ts, Tsify};
use wasm_bindgen::prelude::*;

/// Prints a panic's message and location to the browser console instead of a bare
/// `unreachable` trap.
#[wasm_bindgen(start)]
pub fn start() {
    console_error_panic_hook::set_once();
}

/// Which side of a conversion an engine id was given for.
#[derive(Serialize, Tsify, Debug, Clone, Copy, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Role {
    Source,
    Target,
}

/// The value every export throws. `detail` is the technical cause chain, shown to the
/// user untranslated.
#[derive(Serialize, Tsify, Debug, PartialEq, Eq)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum WasmError {
    UnknownEngine { role: Role, id: String },
    BadOverrides { detail: String },
    BadMissing { detail: String },
    BadMidi { detail: String },
    NoSuchPart { detail: String },
    BadPreset { detail: String },
    Internal { detail: String },
}

fn chain(err: &(dyn Error + 'static)) -> String {
    std::iter::successors(Some(err), |&e| e.source())
        .map(ToString::to_string)
        .collect::<Vec<_>>()
        .join(": ")
}

impl From<ConvertError> for WasmError {
    fn from(err: ConvertError) -> Self {
        match err {
            ConvertError::Codec(codec) => Self::BadMidi {
                detail: chain(&codec),
            },
            ConvertError::NoSuchPart(_) => Self::NoSuchPart {
                detail: err.to_string(),
            },
        }
    }
}

impl From<WasmError> for JsValue {
    fn from(err: WasmError) -> Self {
        err.into_ts()
            .map_or_else(|e| Self::from_str(&e.to_string()), Self::from)
    }
}

impl From<tsify::Error> for WasmError {
    fn from(err: tsify::Error) -> Self {
        Self::Internal {
            detail: err.to_string(),
        }
    }
}

fn engine<'a>(catalog: &'a Catalog, id: &str, role: Role) -> Result<&'a EngineMap, WasmError> {
    catalog.get(id).ok_or_else(|| WasmError::UnknownEngine {
        role,
        id: id.to_owned(),
    })
}

fn from_js<T>(value: Option<Ts<T>>, error: fn(String) -> WasmError) -> Result<T, WasmError>
where
    T: Tsify + DeserializeOwned + Default,
    T::JsType: Clone,
{
    value.map_or_else(
        || Ok(T::default()),
        |v| v.to_rust().map_err(|e| error(e.to_string())),
    )
}

fn to_js_all<T: Tsify + Serialize>(items: &[T]) -> Result<Vec<Ts<T>>, WasmError> {
    items
        .iter()
        .map(|item| item.into_ts().map_err(WasmError::from))
        .collect()
}

struct Settings {
    selection: Selection,
    missing: MissingDrums,
    unrecognized: Unrecognized,
}

/// The mapping of `src` onto `tgt` with these edits and settings, the one way a conversion,
/// a rack and a part question read them.
fn paired<'c>(
    src: &'c EngineMap,
    tgt: &'c EngineMap,
    ov: &Overrides,
    missing: MissingDrums,
    unrecognized: Unrecognized,
) -> Mapping<'c> {
    Mapping::new(src, tgt, ov, missing).with_unrecognized(unrecognized)
}

/// The [`paired`] mapping of the engines `src_id` and `tgt_id` name.
fn mapping<'c>(
    catalog: &'c Catalog,
    src_id: &str,
    tgt_id: &str,
    ov: &Overrides,
    missing: MissingDrums,
    unrecognized: Unrecognized,
) -> Result<Mapping<'c>, WasmError> {
    let src = engine(catalog, src_id, Role::Source)?;
    let tgt = engine(catalog, tgt_id, Role::Target)?;
    Ok(paired(src, tgt, ov, missing, unrecognized))
}

fn convert_file(
    catalog: &Catalog,
    mid: &[u8],
    src_id: &str,
    tgt_id: &str,
    ov: &Overrides,
    settings: &Settings,
) -> Result<Conversion, WasmError> {
    let mapping = mapping(
        catalog,
        src_id,
        tgt_id,
        ov,
        settings.missing,
        settings.unrecognized,
    )?;
    Ok(convert(mid, &mapping, settings.selection.clone())?)
}

#[wasm_bindgen]
pub fn remap(
    mid: &[u8],
    src_id: &str,
    tgt_id: &str,
    overrides: Option<Ts<Overrides>>,
    selection: Option<Ts<Selection>>,
    missing: Option<Ts<MissingDrums>>,
    unrecognized: Option<Ts<Unrecognized>>,
) -> Result<Ts<Conversion>, WasmError> {
    let ov = from_js(overrides, |detail| WasmError::BadOverrides { detail })?;
    let settings = Settings {
        selection: from_js(selection, |detail| WasmError::Internal { detail })?,
        missing: from_js(missing, |detail| WasmError::BadMissing { detail })?,
        unrecognized: from_js(unrecognized, |detail| WasmError::Internal { detail })?,
    };
    let out = convert_file(Catalog::shared(), mid, src_id, tgt_id, &ov, &settings)?;
    Ok(out.into_ts()?)
}

/// The question converting `mid` under `auto` would ask, its parts played as `src_id`'s layout
/// when one is given: the same question [`remap`] asks when `tgt_id` and the settings are its
/// own; nothing when it would convert without asking.
#[wasm_bindgen]
pub fn auto_question(
    mid: &[u8],
    src_id: Option<String>,
    tgt_id: Option<String>,
    overrides: Option<Ts<Overrides>>,
    missing: Option<Ts<MissingDrums>>,
    unrecognized: Option<Ts<Unrecognized>>,
) -> Result<Option<Ts<AutoQuestion>>, WasmError> {
    let catalog = Catalog::shared();
    let ov = from_js(overrides, |detail| WasmError::BadOverrides { detail })?;
    let missing = from_js(missing, |detail| WasmError::BadMissing { detail })?;
    let unrecognized = from_js(unrecognized, |detail| WasmError::Internal { detail })?;
    let source = src_id
        .map(|id| engine(catalog, &id, Role::Source))
        .transpose()?;
    let target = tgt_id
        .map(|id| engine(catalog, &id, Role::Target))
        .transpose()?;
    let paired = source
        .zip(target)
        .map(|(src, tgt)| paired(src, tgt, &ov, missing, unrecognized));
    let known = match (&paired, source) {
        (Some(mapping), _) => Known::Mapping(mapping),
        (None, Some(source)) => Known::Source(source),
        (None, None) => Known::Nothing,
    };
    let question =
        core_auto_question(mid, known).map_err(|e| WasmError::BadMidi { detail: chain(&e) })?;
    question
        .map(|q| q.into_ts().map_err(WasmError::from))
        .transpose()
}

/// The Ableton rack that plays drum MIDI written for `src_id` on `tgt_id` with these edits and
/// settings, as [`remap`] would convert it, named after `preset_name` when one is given.
#[wasm_bindgen]
pub fn remap_rack(
    src_id: &str,
    tgt_id: &str,
    overrides: Option<Ts<Overrides>>,
    missing: Option<Ts<MissingDrums>>,
    unrecognized: Option<Ts<Unrecognized>>,
    preset_name: Option<Ts<PresetName>>,
) -> Result<Ts<RackFile>, WasmError> {
    let ov = from_js(overrides, |detail| WasmError::BadOverrides { detail })?;
    let missing = from_js(missing, |detail| WasmError::BadMissing { detail })?;
    let unrecognized = from_js(unrecognized, |detail| WasmError::Internal { detail })?;
    let preset = preset_name
        .map(|name| name.to_rust())
        .transpose()
        .map_err(|e| WasmError::BadPreset {
            detail: e.to_string(),
        })?;
    let mapping = mapping(
        Catalog::shared(),
        src_id,
        tgt_id,
        &ov,
        missing,
        unrecognized,
    )?;
    Ok(rack_file(&mapping, preset.as_ref().map(PresetName::as_str)).into_ts()?)
}

fn voice_rows(
    catalog: &Catalog,
    src_id: &str,
    tgt_id: &str,
    ov: &Overrides,
    missing: MissingDrums,
) -> Result<Vec<VoicePlan>, WasmError> {
    let unrecognized = Unrecognized::default();
    Ok(mapping(catalog, src_id, tgt_id, ov, missing, unrecognized)?.preview())
}

#[wasm_bindgen]
pub fn plan(
    src_id: &str,
    tgt_id: &str,
    overrides: Option<Ts<Overrides>>,
    missing: Option<Ts<MissingDrums>>,
) -> Result<Vec<Ts<VoicePlan>>, WasmError> {
    let ov = from_js(overrides, |detail| WasmError::BadOverrides { detail })?;
    let missing = from_js(missing, |detail| WasmError::BadMissing { detail })?;
    to_js_all(&voice_rows(
        Catalog::shared(),
        src_id,
        tgt_id,
        &ov,
        missing,
    )?)
}

fn preset_view(json: &str, catalog: &Catalog) -> Result<LoadedPreset, WasmError> {
    parse_preset(json, catalog).map_err(|e| match e {
        PresetError::UnknownSource(id) => WasmError::UnknownEngine {
            role: Role::Source,
            id,
        },
        PresetError::UnknownTarget(id) => WasmError::UnknownEngine {
            role: Role::Target,
            id,
        },
        e @ (PresetError::Parse(_) | PresetError::Format(_) | PresetError::Version(_)) => {
            WasmError::BadPreset { detail: chain(&e) }
        }
    })
}

/// Reads a preset file for import: engines resolved to current ids, unreadable edits
/// listed in `skipped`.
#[wasm_bindgen]
pub fn parse_preset_file(json: &str) -> Result<Ts<LoadedPreset>, WasmError> {
    Ok(preset_view(json, Catalog::shared())?.into_ts()?)
}

fn drums_of(catalog: &Catalog, id: &str, role: Role) -> Result<Vec<Drum>, WasmError> {
    let map = engine(catalog, id, role)?;
    Ok(match role {
        Role::Source => map.source_notes(),
        Role::Target => map.drums(),
    })
}

#[wasm_bindgen]
pub fn engine_drums(tgt_id: &str) -> Result<Vec<Ts<Drum>>, WasmError> {
    to_js_all(&drums_of(Catalog::shared(), tgt_id, Role::Target)?)
}

#[wasm_bindgen]
pub fn engine_notes(src_id: &str) -> Result<Vec<Ts<Drum>>, WasmError> {
    to_js_all(&drums_of(Catalog::shared(), src_id, Role::Source)?)
}

#[wasm_bindgen]
pub fn canon_catalog() -> Result<Vec<Ts<CanonEntry>>, WasmError> {
    let entries: Vec<CanonEntry> = Canon::all().iter().map(|&c| c.into()).collect();
    to_js_all(&entries)
}

/// Every drum family, in the order the app lists them.
#[wasm_bindgen]
pub fn family_order() -> Result<Vec<Ts<Family>>, WasmError> {
    to_js_all(Family::ALL)
}

/// How the 128 notes are written in one octave convention: each note's name and the
/// number of the octave it is in, by note number.
#[derive(Serialize, Tsify)]
#[tsify(missing_as_null, hashmap_as_object)]
pub struct NoteNaming {
    names: Vec<String>,
    octaves: Vec<i8>,
}

/// How the notes are written in every octave convention.
#[derive(Serialize, Tsify)]
#[serde(transparent)]
#[tsify(missing_as_null, hashmap_as_object)]
pub struct NoteNamings(BTreeMap<OctaveBase, NoteNaming>);

fn note_namings() -> NoteNamings {
    NoteNamings(
        OctaveBase::ALL
            .iter()
            .map(|&base| {
                let naming = NoteNaming {
                    names: Note::ALL.map(|n| n.name(base)).to_vec(),
                    octaves: Note::ALL.map(|n| n.octave(base)).to_vec(),
                };
                (base, naming)
            })
            .collect(),
    )
}

/// The names and octave numbers of all 128 notes in every octave convention. The app's
/// build writes them to a file, so the app names notes without calling the module.
#[wasm_bindgen]
pub fn note_naming() -> Result<Ts<NoteNamings>, WasmError> {
    Ok(note_namings().into_ts()?)
}

/// An engine as the pickers list it.
#[derive(Serialize, Tsify, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
#[tsify(missing_as_null, hashmap_as_object)]
pub struct Engine {
    id: EngineId,
    name: String,
    /// The full name, when `name` is a shorter one.
    full_name: Option<String>,
}

fn engines(catalog: &Catalog) -> Vec<Engine> {
    catalog
        .engines()
        .map(|m| Engine {
            id: m.into(),
            name: m.display_name().to_owned(),
            full_name: m.full_name().map(str::to_owned),
        })
        .collect()
}

#[wasm_bindgen]
pub fn engine_catalog() -> Result<Vec<Ts<Engine>>, WasmError> {
    to_js_all(&engines(Catalog::shared()))
}

/// A file the source advice reads, and what converting it would rewrite.
#[derive(Deserialize, Tsify)]
pub struct AdviceFile {
    #[tsify(type = "Uint8Array")]
    bytes: ByteBuf,
    selection: Selection,
}

/// The files the source advice reads.
#[derive(Deserialize, Tsify)]
#[serde(transparent)]
pub struct AdviceFiles(Vec<AdviceFile>);

fn advice_of(
    catalog: &Catalog,
    files: &[AdviceFile],
    src_id: &str,
    tgt_id: Option<&str>,
) -> Result<Advised, WasmError> {
    let source = engine(catalog, src_id, Role::Source)?;
    let target = tgt_id
        .map(|id| engine(catalog, id, Role::Target))
        .transpose()?;
    let hits: NoteHits = files
        .iter()
        .filter_map(|file| note_hits(&file.bytes, file.selection.clone()).ok())
        .sum();
    Ok(core_source_advice(catalog, &hits, source, target))
}

/// What to tell a visitor converting the hits of all `files` that converting each with its
/// selection reads, from `src_id` to `tgt_id`, with the ids it was computed for. A file that
/// does not parse, or lacks a picked part, is left out: converting it says why.
#[wasm_bindgen]
pub fn source_advice(
    files: Ts<AdviceFiles>,
    src_id: &str,
    tgt_id: Option<String>,
) -> Result<Ts<Advised>, WasmError> {
    let AdviceFiles(files) = files.to_rust()?;
    Ok(advice_of(Catalog::shared(), &files, src_id, tgt_id.as_deref())?.into_ts()?)
}

/// The losses of the files of one batch.
#[derive(Deserialize, Tsify)]
#[serde(transparent)]
pub struct Losses(Vec<Loss>);

/// Whether `losses` together are heavy, the share of the hits read that makes the done card
/// warn; a loss that lost more than it read is an error.
#[wasm_bindgen]
pub fn loss_is_heavy(losses: Ts<Losses>) -> Result<bool, WasmError> {
    let Losses(losses) = losses.to_rust()?;
    Ok(losses.into_iter().sum::<Loss>().is_heavy())
}

fn sample_of(catalog: &Catalog, engine_id: &str) -> Result<Vec<u8>, WasmError> {
    Ok(core_sample_file(engine(catalog, engine_id, Role::Source)?))
}

/// A two-bar groove of kick, snare, closed hi-hat and crash on the notes `engine` plays them
/// on, for trying the converter without a file of one's own.
#[wasm_bindgen]
pub fn sample_file(engine: &str) -> Result<Vec<u8>, WasmError> {
    sample_of(Catalog::shared(), engine)
}

#[cfg(test)]
mod tests {
    use midiremap_convert::{ChannelScope, Converted, SourceAdvice};
    use midiremap_testkit::{drums, on, played};

    use super::*;

    #[test]
    fn catalog_names_engines_by_display_name() {
        let engines = engines(&Catalog::builtin());
        let ezd = engines
            .iter()
            .find(|e| e.id.as_str() == "ezdrummer")
            .unwrap();
        assert_eq!(ezd.name, "EZdrummer 3");
    }

    #[test]
    fn catalog_keeps_the_full_name() {
        let engines = engines(&Catalog::builtin());
        let ezd = engines
            .iter()
            .find(|e| e.id.as_str() == "ezdrummer")
            .unwrap();
        assert_eq!(ezd.full_name.as_deref(), Some("Toontrack EZdrummer 3"));
    }

    #[test]
    fn catalog_gives_an_engine_without_a_short_name_no_full_name() {
        let engines = engines(&Catalog::builtin());
        let hertz = engines.iter().find(|e| e.id.as_str() == "hertz").unwrap();
        assert_eq!(hertz.full_name, None);
    }

    const FIXTURE: &str =
        include_str!("../../../crates/convert/tests/golden/my-kit.drumverter.json");

    #[test]
    fn a_rack_for_an_unknown_engine_is_an_unknown_engine_error() {
        let err = mapping(
            &Catalog::builtin(),
            "ggd_invasion",
            "gone",
            &Overrides::default(),
            MissingDrums::Nearest,
            Unrecognized::Remove,
        )
        .err()
        .unwrap();
        assert_eq!(
            err,
            WasmError::UnknownEngine {
                role: Role::Target,
                id: "gone".to_owned(),
            }
        );
    }

    #[test]
    fn preset_view_names_an_unknown_target_engine() {
        let catalog = Catalog::builtin();
        let unknown = FIXTURE.replace("ezdrummer", "gone_engine");
        assert_eq!(
            preset_view(&unknown, &catalog).unwrap_err(),
            WasmError::UnknownEngine {
                role: Role::Target,
                id: "gone_engine".to_owned(),
            }
        );
    }

    #[test]
    fn an_unknown_source_engine_error_names_its_role_and_id() {
        let catalog = Catalog::builtin();
        let err = voice_rows(
            &catalog,
            "nope",
            "ezdrummer",
            &Overrides::default(),
            MissingDrums::Nearest,
        )
        .err()
        .unwrap();
        assert_eq!(
            err,
            WasmError::UnknownEngine {
                role: Role::Source,
                id: "nope".to_owned(),
            }
        );
    }

    #[test]
    fn an_unknown_target_engine_error_names_its_role_and_id() {
        let catalog = Catalog::builtin();
        assert_eq!(
            drums_of(&catalog, "gone", Role::Target).err().unwrap(),
            WasmError::UnknownEngine {
                role: Role::Target,
                id: "gone".to_owned(),
            }
        );
    }

    #[test]
    fn a_bad_midi_error_serializes_as_a_tagged_object() {
        assert_eq!(
            serde_json::to_value(WasmError::BadMidi {
                detail: "invalid midi".into()
            })
            .unwrap(),
            serde_json::json!({ "kind": "badMidi", "detail": "invalid midi" })
        );
    }

    #[test]
    fn an_unknown_engine_error_serializes_as_a_tagged_object() {
        assert_eq!(
            serde_json::to_value(WasmError::UnknownEngine {
                role: Role::Target,
                id: "x".into()
            })
            .unwrap(),
            serde_json::json!({ "kind": "unknownEngine", "role": "target", "id": "x" })
        );
    }

    #[test]
    fn the_typescript_channel_scope_lists_exactly_the_scopes() {
        let channels = (1..=16).map(|channel: u8| channel.to_string());
        let scopes: Vec<String> = ["auto", "all"]
            .map(str::to_owned)
            .into_iter()
            .chain(channels)
            .map(|text| text.parse::<ChannelScope>().unwrap())
            .map(|scope| format!("\"{scope}\""))
            .collect();
        let declared = <ChannelScope as Tsify>::DECL;
        assert!(
            declared.ends_with(&format!(
                "export type ChannelScope = {};",
                scopes.join(" | ")
            )),
            "{declared}"
        );
    }

    #[test]
    fn a_bad_midi_files_detail_carries_its_cause() {
        let catalog = Catalog::builtin();
        let midi = convert_file(
            &catalog,
            b"garbage",
            "ggd_invasion",
            "ezdrummer",
            &Overrides::default(),
            &Settings {
                selection: Selection::default(),
                missing: MissingDrums::Nearest,
                unrecognized: Unrecognized::Remove,
            },
        )
        .err()
        .unwrap();
        assert_eq!(
            midi,
            WasmError::BadMidi {
                detail: "MIDI parse error: invalid midi: not a midi file".to_owned()
            }
        );
    }

    fn converted_unrecognized(unrecognized: Unrecognized) -> Converted {
        let conversion = convert_file(
            &Catalog::builtin(),
            &drums(&[(0, on(99))]),
            "ggd_invasion",
            "ezdrummer",
            &Overrides::default(),
            &Settings {
                selection: Selection::default(),
                missing: MissingDrums::Nearest,
                unrecognized,
            },
        )
        .unwrap();
        match conversion {
            Conversion::Done(converted) => converted,
            Conversion::Ask { .. } => panic!("the conversion asked which parts are the drums"),
        }
    }

    #[test]
    fn a_kept_unrecognized_note_is_written_out_unchanged() {
        let out = converted_unrecognized(Unrecognized::Keep);
        assert_eq!(out.bytes, drums(&[(0, on(99))]));
    }

    #[test]
    fn a_removed_unrecognized_note_is_left_out() {
        let out = converted_unrecognized(Unrecognized::Remove);
        assert_ne!(out.bytes, drums(&[(0, on(99))]));
    }

    #[test]
    fn a_kept_unrecognized_note_is_still_reported() {
        let out = converted_unrecognized(Unrecognized::Keep);
        assert_eq!(out.report.unmapped_source().count(), 1);
    }

    #[test]
    fn the_typescript_unrecognized_lists_exactly_the_choices() {
        let declared = <Unrecognized as Tsify>::DECL;
        assert!(
            declared.ends_with(r#"export type Unrecognized = "remove" | "keep";"#),
            "{declared}"
        );
    }

    #[test]
    fn a_bad_preset_files_detail_carries_its_cause() {
        let catalog = Catalog::builtin();
        let WasmError::BadPreset { detail } = preset_view("{", &catalog).unwrap_err() else {
            panic!("not BadPreset");
        };
        assert!(
            detail.starts_with("not a preset file: EOF while parsing"),
            "{detail}"
        );
    }

    fn ggd_advice(mids: &[&[u8]]) -> Advised {
        let files: Vec<AdviceFile> = mids
            .iter()
            .map(|mid| AdviceFile {
                bytes: ByteBuf::from(*mid),
                selection: Selection::default(),
            })
            .collect();
        advice_of(
            &Catalog::builtin(),
            &files,
            "ggd_invasion",
            Some("ezdrummer"),
        )
        .unwrap()
    }

    fn missed(advised: &Advised) -> Option<(u32, u32)> {
        match advised.advice() {
            SourceAdvice::LooksLikeTarget(named) | SourceAdvice::Suggest { named, .. } => {
                Some((named.missing, named.hits))
            }
            SourceAdvice::Fits | SourceAdvice::Unknown => None,
        }
    }

    #[test]
    fn source_advice_for_an_unknown_target_names_it_as_the_target() {
        assert_eq!(
            advice_of(&Catalog::builtin(), &[], "ggd_invasion", Some("gone")).unwrap_err(),
            WasmError::UnknownEngine {
                role: Role::Target,
                id: "gone".to_owned(),
            }
        );
    }

    #[test]
    fn source_advice_for_an_unknown_source_names_it_as_the_source() {
        assert_eq!(
            advice_of(&Catalog::builtin(), &[], "gone", None).unwrap_err(),
            WasmError::UnknownEngine {
                role: Role::Source,
                id: "gone".to_owned(),
            }
        );
    }

    #[test]
    fn source_advice_sums_the_hits_of_every_file() {
        let one = played(&[(24, 8), (99, 4)]);
        let two = played(&[(26, 4)]);
        assert_eq!(missed(&ggd_advice(&[&one, &two])), Some((4, 16)));
    }

    #[test]
    fn source_advice_leaves_out_a_file_that_does_not_parse() {
        let good = played(&[(24, 12), (99, 4)]);
        assert_eq!(missed(&ggd_advice(&[&good, b"garbage"])), Some((4, 16)));
    }

    #[test]
    fn a_sample_for_an_unknown_engine_names_it_as_the_source() {
        assert_eq!(
            sample_of(&Catalog::builtin(), "gone").unwrap_err(),
            WasmError::UnknownEngine {
                role: Role::Source,
                id: "gone".to_owned(),
            }
        );
    }

    #[test]
    fn a_preset_name_is_typed_for_typescript_as_a_brand() {
        assert!(
            <PresetName as Tsify>::DECL.ends_with(
                r#"export type PresetName = string & { readonly __brand: "PresetName" };"#
            ),
            "{}",
            <PresetName as Tsify>::DECL
        );
    }
}
