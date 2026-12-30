import { useCallback, useEffect, useReducer, useRef } from 'react';
import type { Converter } from './converter';
import type { BatchResult, FailedFile } from './batch';
import type { EnginePair } from '../../engine/enginePair';
import { toAppError, type AppError } from '../../engine/errors';
import type { ChannelScope, EngineId, Part } from '../../engine/midiremap';
import { keyFor, type ConvertSetup } from '../selection/convertSetup';
import { mergedFiles } from './mergedFiles';
import { asksForParts, pickedParts, type PickedParts } from '../../setup/part';
import { withoutMidExtension, type FileResult, type LoadedFile } from '../../setup/files';

/** A result on show, with the address its download link opens. */
export interface ResultFile extends FileResult {
  url: string;
}

export type Conv =
  | { kind: 'idle' }
  | { kind: 'running' }
  | { kind: 'done'; pair: EnginePair; results: ResultFile[]; failures: FailedFile[]; heavy: boolean }
  | { kind: 'error'; failures: FailedFile[]; error: AppError };

/** A finished run that converted at least one file. */
export type Converted = Extract<Conv, { kind: 'done' }> & { results: [ResultFile, ...ResultFile[]] };

/** Whether `conv` finished with at least one converted file. */
export function isConverted(conv: Conv): conv is Converted {
  return conv.kind === 'done' && conv.results.length > 0;
}

const NO_RESULTS: ResultFile[] = [];
const NO_FAILURES: FailedFile[] = [];

/**
 * The names the converted `inputs` are saved under: `beat-ezdrummer.mid`, and `beat-ezdrummer-2.mid`
 * where an earlier one has that name, as `beat.mid` and `beat.midi` would share it. Names that differ
 * only in case are one: Windows and macOS unpack them into one file. Lower case alone would tell `Σ`
 * from `ς`, which they do not.
 */
function savedNames(inputs: LoadedFile[], tgt: EngineId): string[] {
  const taken = new Set<string>();
  const caseless = (name: string) => name.toUpperCase().toLowerCase();
  return inputs.map((input) => {
    const stem = `${withoutMidExtension(input.name)}-${tgt}`;
    let name = `${stem}.mid`;
    for (let n = 2; taken.has(caseless(name)); n += 1) name = `${stem}-${n}.mid`;
    taken.add(caseless(name));
    return name;
  });
}

/** The files `conv` converted. */
export const resultsOf = (conv: Conv): ResultFile[] => (conv.kind === 'done' ? conv.results : NO_RESULTS);

/** The files `conv` could not convert. */
export const failuresOf = (conv: Conv): FailedFile[] => (conv.kind === 'done' || conv.kind === 'error' ? conv.failures : NO_FAILURES);

/** What a run of the converter came to, when it was not stopped: a batch that returned, or the call failing as a whole. */
type ConvertOutcome =
  | { kind: 'done'; ok: ResultFile[]; failed: FailedFile[] }
  | { kind: 'failed'; error: AppError };

type Stored = Exclude<Conv, { kind: 'idle' }> & { key: string };

/** The drum parts picked for each file, by file name; a file with none picked has no entry. */
export type Picks = Readonly<Record<string, PickedParts>>;

/** The files, the names the last add skipped and those it replaced, the parts picked, and the run on show. */
interface State {
  files: LoadedFile[];
  skipped: string[];
  replaced: string[];
  picks: Picks;
  conv: Stored | { kind: 'idle' };
}

const NO_PICKS: Picks = {};

/** `picks` after `parts` are chosen for the file `name`. */
export function withPick(picks: Picks, name: string, parts: Part[]): Picks {
  const { [name]: _previous, ...others } = picks;
  const chosen = pickedParts(parts);
  return chosen === undefined ? others : { ...others, [name]: chosen };
}

/** `files` with the parts picked for each attached, when the channel is one parts are picked under. */
export function withPicks(files: LoadedFile[], picks: Picks, channel: ChannelScope): LoadedFile[] {
  if (!asksForParts(channel)) return files;
  return files.map((f) => {
    const parts = picks[f.name];
    return parts === undefined ? f : { ...f, parts };
  });
}

/** No run on show. */
export const IDLE = { kind: 'idle' } as const satisfies Conv;

type Action =
  | { type: 'SETUP_CHANGED' }
  | { type: 'ADD_FILES'; files: LoadedFile[]; skipped: string[] }
  | { type: 'REMOVE_FILE'; name: string }
  | { type: 'CLEAR_FILES' }
  | { type: 'SET_PARTS'; name: string; parts: Part[] }
  | { type: 'CONVERT_START'; key: string }
  | { type: 'CONVERT_DONE'; key: string; pair: EnginePair; results: ResultFile[]; failures: FailedFile[]; heavy: boolean }
  | { type: 'CONVERT_ERROR'; key: string; failures: FailedFile[]; error: AppError };

const INITIAL: State = { files: [], skipped: [], replaced: [], picks: NO_PICKS, conv: { kind: 'idle' } };

/** `state` with `incoming` merged in: a replaced file's parts are forgotten, and any file added takes the run on show away. */
function added(state: State, incoming: LoadedFile[], skipped: string[]): State {
  const merged = mergedFiles(state.files, incoming);
  if (merged === null) return { ...state, skipped, replaced: [] };
  const picks = Object.fromEntries(Object.entries(state.picks).filter(([name]) => !merged.fresh.has(name)));
  return { files: merged.files, skipped, replaced: merged.replaced, picks, conv: { kind: 'idle' } };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'ADD_FILES':
      return added(state, action.files, action.skipped);
    case 'REMOVE_FILE': {
      const { [action.name]: _dropped, ...picks } = state.picks;
      return {
        files: state.files.filter((f) => f.name !== action.name),
        skipped: [],
        replaced: [],
        picks,
        conv: { kind: 'idle' },
      };
    }
    case 'CLEAR_FILES':
      return INITIAL;
    case 'SET_PARTS':
      return { ...state, picks: withPick(state.picks, action.name, action.parts), conv: { kind: 'idle' } };
    case 'SETUP_CHANGED':
      return { ...state, conv: { kind: 'idle' } };
    case 'CONVERT_START':
      return { ...state, conv: { kind: 'running', key: action.key } };
    case 'CONVERT_DONE':
      return {
        ...state,
        conv: { kind: 'done', key: action.key, pair: action.pair, results: action.results, failures: action.failures, heavy: action.heavy },
      };
    case 'CONVERT_ERROR':
      return {
        ...state,
        conv: { kind: 'error', key: action.key, failures: action.failures, error: action.error },
      };
  }
}

/**
 * Files and their conversion. `settingsKey` identifies everything a result depends on
 * besides the files; a result made under another key reads as idle. Each run is handed the
 * setup it converts from and converts under that setup's key, so a run started together with
 * a settings change converts the new setup and is not stale; a run
 * handed the files it converts is not stale when they were added in the same event.
 * A run still converting is stopped through its abort signal when another starts, when
 * the files or the selection change, and when the screen goes away.
 */
export function useConverter(converter: Pick<Converter, 'convert'>, settingsKey: string) {
  const [{ files, skipped, replaced, picks, conv: stored }, dispatch] = useReducer(reducer, INITIAL);
  const conv: Conv = stored.kind !== 'idle' && stored.key !== settingsKey ? IDLE : stored;
  const running = useRef<AbortController | null>(null);
  const stop = useCallback(() => {
    running.current?.abort();
    running.current = null;
  }, []);
  useEffect(() => stop, [stop]);

  const liveUrls = useRef<string[]>([]);
  useEffect(() => {
    const urls = stored.kind === 'done' ? stored.results.map((r) => r.url) : [];
    for (const u of liveUrls.current) if (!urls.includes(u)) URL.revokeObjectURL(u);
    liveUrls.current = urls;
  }, [stored]);
  useEffect(
    () => () => {
      liveUrls.current.forEach((u) => URL.revokeObjectURL(u));
    },
    [],
  );

  const addFiles = useCallback((incoming: LoadedFile[], skippedNames: string[] = []) => {
    if (incoming.length > 0) stop();
    dispatch({ type: 'ADD_FILES', files: incoming, skipped: skippedNames });
  }, [stop]);
  const removeFile = useCallback((name: string) => {
    stop();
    dispatch({ type: 'REMOVE_FILE', name });
  }, [stop]);
  const clearFiles = useCallback(() => {
    stop();
    dispatch({ type: 'CLEAR_FILES' });
  }, [stop]);
  const setParts = useCallback((name: string, parts: Part[]) => {
    stop();
    dispatch({ type: 'SET_PARTS', name, parts });
  }, [stop]);
  const reset = useCallback(() => {
    stop();
    dispatch({ type: 'SETUP_CHANGED' });
  }, [stop]);

  const convert = useCallback(
    async (setup: ConvertSetup, only?: LoadedFile[]): Promise<ConvertOutcome | null> => {
      const { pair, overrides, channel, missing, unrecognized } = setup;
      const key = keyFor(setup);
      const toConvert = only ?? withPicks(files, picks, channel);
      if (toConvert.length === 0) return null;
      stop();
      const run = new AbortController();
      running.current = run;
      dispatch({ type: 'CONVERT_START', key });
      let batch: BatchResult;
      try {
        batch = await converter.convert(toConvert, { pair, overrides, missing, unrecognized }, channel, run.signal);
      } catch (err) {
        if (run.signal.aborted) return null;
        const error = toAppError(err);
        dispatch({ type: 'CONVERT_ERROR', key, failures: [], error });
        return { kind: 'failed', error };
      }
      if (run.signal.aborted) return null;
      const names = savedNames(batch.ok.map((file) => file.input), pair.tgt);
      const ok: ResultFile[] = batch.ok.map((file, i) => ({
        ...file,
        name: names[i],
        url: URL.createObjectURL(new Blob([file.bytes], { type: 'audio/midi' })),
      }));
      const asked: FailedFile[] = batch.asked.map((name) => ({ name, error: { kind: 'needsParts' } }));
      const bad = [...batch.failed, ...asked];
      // The card names a file that waits for its parts itself, with the way to its question.
      if (ok.length > 0 || bad.length === 0) dispatch({ type: 'CONVERT_DONE', key, pair, results: ok, failures: batch.failed, heavy: batch.heavy });
      else dispatch({ type: 'CONVERT_ERROR', key, failures: bad, error: bad[0].error });
      return { kind: 'done', ok, failed: bad };
    },
    [converter, files, picks, stop],
  );

  return {
    files,
    skipped,
    replaced,
    picks,
    setParts,
    conv,
    addFiles,
    removeFile,
    clearFiles,
    reset,
    convert,
  };
}
