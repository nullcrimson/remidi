import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { cameBack } from '../browser/arrival';
import { vocabularyOf } from '../engine/canon';
import type { ChannelScope, Engine, EngineId, MissingDrums, OctaveBase, Unrecognized } from '../engine/midiremap';
import { pairOf } from '../engine/enginePair';
import { track } from '../stats/stats';
import { knownEdits, type StoredEdits } from '../setup/overrides';
import { preselection } from './selection/preselect';
import type { Runtime } from './run/runtime';
import type { SelectionEvent } from '../setup/setup';
import { suggestedFrom, type PickVia } from '../setup/source';
import { loadSession, restored, saveSession, tabHasSession } from './selection/session';
import { screenOf, step } from './selection/screen';
import { IDLE, resultsOf, useConverter, withPick, withPicks, type Conv } from './run/useConverter';
import { convertSetupOf, keyFor, leftBy } from './selection/convertSetup';
import { convertActions, type ConvertActions } from './convertActions';
import { usePartQuestions, type Offer } from './parts/partQuestions';
import { useSourceAdvice } from './source/useSourceAdvice';
import { useSourceQuestion } from './source/useSourceQuestion';
import { useTrackedRun } from './useTrackedRun';
import { offeredAdvice } from './source/sourceOffer';
import type { Assigning } from '../editor/assigning';
import type { EditFilter } from '../editor/editFilter';
import { useEditor } from '../editor/useEditor';
import { useEngineCatalog } from '../engine-picker/useEngineCatalog';

const NO_ENGINES: Engine[] = [];

/**
 * The conversion step: unready until both engines are chosen, with no run on show; then the
 * ways to convert the setup on show, and what its last run came to.
 */
type ConvertRun = { kind: 'unready'; conv: typeof IDLE } | { kind: 'ready'; actions: ConvertActions; conv: Conv };

const UNREADY: ConvertRun = { kind: 'unready', conv: IDLE };

/**
 * Screen state for the converter. The last setup (engines, settings, unsaved edits) is
 * restored from the session and saved on every change; once the catalog loads, the engine pair of
 * a link the visitor followed wins and anything this version no longer knows is dropped. A page the
 * browser brings back stays as the tab left it, though the link is still in its address. Until then the
 * editor is empty and the session keeps its stored edits. A change to what is converted is one
 * {@link SelectionEvent}, which also takes the run on show away.
 */
export function useRemapper({ load, converter: batches }: Runtime) {
  const [returned] = useState(() => cameBack() && tabHasSession());
  const [session] = useState(loadSession);
  const [screen, dispatch] = useReducer(step, session, screenOf);
  const { setup, oct, view, overlay } = screen;
  const { src: source, tgt, channel, missing, unrecognized, presetId, overrides } = setup;
  const src = source?.id ?? null;
  const catalog = useEngineCatalog(load, (list, loaded) => {
    const named = preselection(window.location, list);
    const leftSince = returned && ((named?.src ?? session.src) !== session.src || (named?.tgt ?? session.tgt) !== session.tgt);
    const link = leftSince ? null : named;
    for (const event of restored(session, link, list, vocabularyOf(loaded.canonCatalog()))) dispatch({ of: 'setup', event });
  });
  const pair = useMemo(() => pairOf(src, tgt), [src, tgt]);
  const core = catalog.status === 'ready' ? catalog.core : null;
  const editor = useEditor({ core, pair, missing, overrides, overlay, dispatch });
  const { vocabulary } = editor;
  const current = useMemo(() => convertSetupOf(setup), [setup]);
  const settingsKey = current === null ? '' : keyFor(current);
  const converter = useConverter(batches, settingsKey);
  const { reset: takeRunAway, convert: runConvert } = converter;
  const picked = useMemo(() => withPicks(converter.files, converter.picks, channel), [converter.files, converter.picks, channel]);
  const { advised, settled: adviceSettled } = useSourceAdvice(batches, picked, channel, src, tgt);
  const questionSetup = useMemo(
    () => ({ src, tgt, overrides, missing, unrecognized }),
    [src, tgt, overrides, missing, unrecognized],
  );
  const questions = usePartQuestions(core, converter.files, questionSetup, channel, converter.picks, resultsOf(converter.conv));
  const askedReported = useRef(new Set<string>());
  useEffect(() => {
    for (const q of questions.asked) {
      if (askedReported.current.has(q.file)) continue;
      askedReported.current.add(q.file);
      track('parts-asked', { parts: q.parts.length });
    }
  }, [questions.asked]);
  const offered = useMemo(() => offeredAdvice(advised, src, tgt, overrides.srcEdits), [advised, src, tgt, overrides.srcEdits]);

  const emit = useCallback(
    (event: SelectionEvent) => {
      dispatch({ of: 'setup', event });
      takeRunAway();
    },
    [takeRunAway],
  );

  const chooseSrc = useCallback((id: EngineId) => emit({ type: 'chooseSrc', id, via: 'picked' }), [emit]);
  const chooseTgt = useCallback((id: EngineId) => emit({ type: 'chooseTgt', id }), [emit]);
  const swap = useCallback(() => emit({ type: 'swap', via: 'picked' }), [emit]);
  const setChannel = useCallback((c: ChannelScope) => emit({ type: 'setChannel', channel: c }), [emit]);
  const setMissing = useCallback((m: MissingDrums) => emit({ type: 'setMissing', missing: m }), [emit]);
  const setUnrecognized = useCallback((u: Unrecognized) => emit({ type: 'setUnrecognized', unrecognized: u }), [emit]);
  const setOct = useCallback((o: OctaveBase) => dispatch({ of: 'view', event: { type: 'setOct', oct: o } }), []);
  const openEditor = useCallback(
    (show: EditFilter, assigning: Assigning | null) => dispatch({ of: 'view', event: { type: 'openEditor', show, assigning } }),
    [],
  );
  const closeEditor = useCallback(() => dispatch({ of: 'view', event: { type: 'closeEditor' } }), []);
  const setPreset = useCallback(
    (id: string | null) => dispatch({ of: 'setup', event: { type: 'setPreset', presetId: id } }),
    [],
  );

  // In an effect, so that only a state that rendered is stored: a reload must not bring back one that crashed the page.
  useEffect(() => {
    const { edits, srcEdits }: StoredEdits = catalog.status === 'ready' ? overrides : session;
    saveSession({ src, tgt, oct, channel, missing, unrecognized, presetId, edits, srcEdits });
  }, [catalog.status, session, src, tgt, oct, channel, missing, unrecognized, presetId, overrides]);

  const loadMapping = useCallback(
    (m: { id?: string; src: EngineId; tgt: EngineId } & StoredEdits): number => {
      const kept = knownEdits(m, vocabulary);
      emit({
        type: 'loadMapping',
        src: m.src,
        tgt: m.tgt,
        presetId: m.id ?? null,
        known: kept,
      });
      return kept.skipped;
    },
    [vocabulary, emit],
  );

  const run = useTrackedRun(runConvert, batches, picked);
  const sourceQuestion = useSourceQuestion({ offered, files: converter.files, picks: converter.picks, channel, src, tgt });
  const { markAsked, answered } = sourceQuestion;
  const suggested = useMemo<PickVia>(() => ({ kind: 'suggested', from: current === null ? null : leftBy(current) }), [current]);
  const chooseSuggested = useCallback(
    (id: EngineId) => emit({ type: 'chooseSrc', id, via: suggested }),
    [emit, suggested],
  );
  const readAs = suggestedFrom(source);
  const ready = useMemo(() => picked.filter((f) => !questions.waiting.has(f.name)), [picked, questions.waiting]);
  const { files: queued, picks, setParts } = converter;
  const actions = useMemo(() => {
    if (current === null) return null;
    const alsoPick = (offer: Offer) => {
      setParts(offer.file, offer.withOffers);
      return withPicks(queued, withPick(picks, offer.file, offer.withOffers), channel);
    };
    return convertActions({ setup, current, suggested, run, ready, emit, answered, markAsked, vocabulary, alsoPick });
  }, [setup, current, suggested, run, ready, emit, answered, markAsked, vocabulary, setParts, queued, picks, channel]);
  const conversion: ConvertRun = actions === null ? UNREADY : { kind: 'ready', actions, conv: converter.conv };

  return {
    catalog,
    core,
    engines: catalog.status === 'ready' ? catalog.engines : NO_ENGINES,
    src,
    tgt,
    pair,
    oct,
    channel,
    missing,
    unrecognized,
    presetId,
    files: converter.files,
    picks: converter.picks,
    setParts: converter.setParts,
    questions,
    conversion,
    sourceQuestion,
    readAs,
    offered,
    adviceSettled,
    skipped: converter.skipped,
    replaced: converter.replaced,
    view,
    editor,
    chooseSrc,
    chooseSuggested,
    chooseTgt,
    swap,
    setOct,
    setChannel,
    setMissing,
    setUnrecognized,
    addFiles: converter.addFiles,
    removeFile: converter.removeFile,
    clearFiles: converter.clearFiles,
    openEditor,
    closeEditor,
    loadMapping,
    setPreset,
  };
}

export type Remapper = ReturnType<typeof useRemapper>;
