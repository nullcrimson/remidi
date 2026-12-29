import { useCallback, useEffect, useMemo, useReducer } from 'react';
import { closingProps, EMPTY_TALLY, tallyReducer, type CloseHow, type PickVia } from './editorTally';
import { track } from '../stats/stats';
import type { EditorEvent, Overlay, Pick } from './overlay';
import { toAppError, type AppError } from '../engine/errors';
import type { Canon, Midiremap, MissingDrums, Note, Overrides, VoicePlan } from '../engine/midiremap';
import type { EnginePair } from '../engine/enginePair';
import { byCanon } from '../engine/canon';
import { byNote, octaveIndexOf } from '../engine/notes';
import type { EditEvent } from '../setup/setup';
import { useEngineData } from './useEngineData';
import { leadNote, playedNote } from '../engine/outcome';

const DEFAULT_PICK_OCTAVE = 2;

/** The note editor over the edits and the overlay, which its changes go back to through `dispatch`. */
export function useEditor({ core, pair, missing, overrides, overlay, dispatch }: {
  core: Midiremap | null;
  pair: EnginePair | null;
  missing: MissingDrums;
  overrides: Overrides;
  overlay: Overlay | null;
  dispatch: (event: EditorEvent) => void;
}) {
  const { edits, srcEdits } = overrides;
  const change = useCallback((event: EditEvent) => dispatch({ of: 'setup', event }), [dispatch]);
  const show = useCallback((shown: Overlay) => dispatch({ of: 'overlay', event: { type: 'show', overlay: shown } }), [dispatch]);
  const [tally, count] = useReducer(tallyReducer, EMPTY_TALLY);
  const { targetDrums, sourceNotes, canonOptions, vocabulary, families, error: dataError }
    = useEngineData(core, pair);

  const { rows, planError } = useMemo<{ rows: VoicePlan[]; planError: AppError | null }>(() => {
    if (!core) return { rows: [], planError: null };
    if (dataError !== null) return { rows: [], planError: dataError };
    if (!pair) return { rows: [], planError: null };
    try {
      return { rows: core.plan(pair, overrides, missing), planError: null };
    } catch (err) {
      return { rows: [], planError: toAppError(err) };
    }
  }, [core, pair, overrides, missing, dataError]);

  const failedKind = planError === null ? null : planError.kind;
  useEffect(() => {
    if (failedKind !== null) track('plan-failed', { kind: failedKind });
  }, [failedKind, pair?.src, pair?.tgt]);

  const setPickOct = useCallback((pick: Pick, octIndex: number) => show({ ...pick, octIndex }), [show]);
  const defaultNotesOf = useCallback(
    (canon: Canon) => sourceNotes.filter((n) => n.canon === canon).map((n) => n.note),
    [sourceNotes],
  );
  const chooseNote = useCallback(
    ({ canon }: Pick, note: Note) => {
      const row = rows.find((r) => r.canon === canon);
      if (row) change({ type: 'setTarget', canon, note, defaultNote: row.defaultTgtNote });
    },
    [rows, change],
  );
  const chooseSrcNote = useCallback(
    ({ canon }: Pick, note: Note) => {
      const row = rows.find((r) => r.canon === canon);
      if (!row) return;
      const owner = rows.find((r) => r.canon !== canon && r.srcNotes.includes(note));
      change({ type: 'setSource', canon, note, prevNote: leadNote(row), defaultNotes: defaultNotesOf(canon) });
      if (owner) show({ kind: 'notice', canon, note, from: owner.label });
    },
    [rows, change, show, defaultNotesOf],
  );
  const setSrcCanon = useCallback((note: Note, canon: Canon) => change({ type: 'assign', note, canon }), [change]);
  const clearSrcCanon = useCallback((note: Note) => change({ type: 'unassign', note }), [change]);
  const closePick = useCallback(() => dispatch({ of: 'overlay', event: { type: 'closePick' } }), [dispatch]);
  const reset = useCallback(() => change({ type: 'resetEdits' }), [change]);

  const openPick = useCallback(
    (canon: Canon) => {
      const row = rows.find((r) => r.canon === canon);
      if (!row) return;
      const note = edits[canon] ?? playedNote(row.outcome) ?? leadNote(row);
      show({
        kind: 'tgt',
        canon,
        octIndex: note === null ? DEFAULT_PICK_OCTAVE : octaveIndexOf(note),
      });
    },
    [edits, rows, show],
  );
  const openSrcPick = useCallback(
    (canon: Canon) => {
      const row = rows.find((r) => r.canon === canon);
      if (!row) return;
      const note = leadNote(row) ?? playedNote(row.outcome);
      show({
        kind: 'src',
        canon,
        octIndex: note === null ? DEFAULT_PICK_OCTAVE : octaveIndexOf(note),
      });
    },
    [rows, show],
  );

  const defaultCanon = useMemo(
    () => new Map(sourceNotes.map((n) => [n.note, n.canon])),
    [sourceNotes],
  );
  const changedSrc = useMemo(() => {
    const set = new Set<Canon>();
    for (const [note, canon] of byNote(srcEdits)) {
      if (canon !== null) set.add(canon);
      const owner = defaultCanon.get(note);
      if (owner !== undefined && owner !== canon) set.add(owner);
    }
    return set;
  }, [srcEdits, defaultCanon]);
  const changed = useMemo(
    () => new Set([...changedSrc, ...byCanon(edits).map(([canon]) => canon)]),
    [changedSrc, edits],
  );
  const resetRow = useCallback(
    (canon: Canon) => {
      count({ type: 'rowReset' });
      change({
        type: 'resetDrum',
        canon,
        defaultNotes: defaultNotesOf(canon),
      });
    },
    [defaultNotesOf, change],
  );
  const beginSession = useCallback(() => count({ type: 'open' }), []);
  const countPick = useCallback((via: PickVia) => count({ type: 'pick', via }), []);
  const countFilter = useCallback(() => count({ type: 'filter' }), []);
  /** The plan `opening` made, or null when there is none to compare with. */
  const planOf = useCallback((opening: Overrides) => {
    if (!core || !pair || planError !== null) return null;
    try {
      return core.plan(pair, opening, missing);
    } catch {
      return null;
    }
  }, [core, pair, missing, planError]);
  const endSession = useCallback(
    (how: CloseHow | 'left', opening: Overrides) => {
      track('editor-closed', closingProps(how, opening, { edits, srcEdits }, tally, { opened: planOf(opening) ?? rows, closed: rows }));
    },
    [planOf, edits, srcEdits, tally, rows],
  );
  return {
    edits,
    srcEdits,
    overlay,
    rows,
    planError,
    targetDrums,
    sourceNotes,
    canonOptions,
    vocabulary,
    families,
    changed,
    changedSrc,
    resetRow,
    beginSession,
    countPick,
    countFilter,
    endSession,
    openPick,
    openSrcPick,
    setPickOct,
    chooseNote,
    chooseSrcNote,
    setSrcCanon,
    clearSrcCanon,
    closePick,
    reset,
  };
}

export type Editor = ReturnType<typeof useEditor>;
