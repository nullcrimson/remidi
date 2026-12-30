import { useMemo } from 'react';
import { toAppError } from '../../engine/errors';
import type { FileResult, LoadedFile } from '../../setup/files';
import type {
  AskReason,
  ChannelScope,
  FileParts,
  Midiremap,
  Part,
  PartSummary,
  QuestionSetup,
} from '../../engine/midiremap';
import { asksForParts, samePart, type PickedParts } from '../../setup/part';
import type { FailedFile } from '../run/batch';
import type { Picks } from '../run/useConverter';

/** The parts of one file. */
export type PartList = FileParts & { file: string };

/** A file converting under `auto` would ask about, with the question it asks. */
type PartQuestion = PartList & { asks: AskReason };

/** Parts a conversion left as they are beside channel-10 drums in their track, and the pick that converts them too. */
export interface Offer {
  file: string;
  parts: PartSummary[];
  withOffers: PickedParts;
}

interface PartQuestions {
  /** Each file `auto` would ask about, in file order. */
  asked: PartQuestion[];
  /** The files whose parts are on show to tick, in file order: those asked about, and those with parts picked. */
  listed: PartList[];
  /** The files whose parts could not be read, and why: converting them fails the same way. */
  unreadable: FailedFile[];
  /** The asked files no part is picked in yet. */
  waiting: ReadonlySet<string>;
  /** The parts each converted file left beside its channel-10 drums. */
  offers: Offer[];
}

type Read = { kind: 'read'; list: PartList } | { kind: 'unreadable'; failure: FailedFile };

const isAsked = (list: PartList): list is PartQuestion => list.asks !== null;

function readParts(core: Midiremap, file: LoadedFile, setup: QuestionSetup): Read {
  try {
    return { kind: 'read', list: { file: file.name, ...core.fileParts(file.bytes, setup) } };
  } catch (err) {
    return { kind: 'unreadable', failure: { name: file.name, error: toAppError(err) } };
  }
}

/** The offer of `result`, when its conversion left parts beside its channel-10 drums. */
function offerOf(result: FileResult): Offer[] {
  const [first, ...rest] = result.offers;
  if (first === undefined) return [];
  return [{
    file: result.input.name,
    parts: result.offers,
    withOffers: [first.part, ...rest.map((o) => o.part), ...result.picked],
  }];
}

/** The questions `auto` asks about `files`, which of them wait for a pick, whose parts are on show, and what the last conversion offers. */
export function usePartQuestions(
  core: Midiremap | null,
  files: LoadedFile[],
  setup: QuestionSetup,
  channel: ChannelScope,
  picks: Picks,
  results: FileResult[],
): PartQuestions {
  const read = useMemo(
    () => (core === null || !asksForParts(channel) ? [] : files.map((f) => readParts(core, f, setup))),
    [core, files, setup, channel],
  );
  const lists = useMemo(() => read.flatMap((r) => (r.kind === 'read' ? [r.list] : [])), [read]);
  const asked = useMemo(() => lists.filter(isAsked), [lists]);
  const listed = useMemo(() => lists.filter((l) => isAsked(l) || picks[l.file] !== undefined), [lists, picks]);
  const unreadable = useMemo(() => read.flatMap((r) => (r.kind === 'unreadable' ? [r.failure] : [])), [read]);
  const waiting = useMemo(
    () => new Set(asked.filter((q) => picks[q.file] === undefined).map((q) => q.file)),
    [asked, picks],
  );
  const offers = useMemo(() => results.flatMap(offerOf), [results]);
  return { asked, listed, unreadable, waiting, offers };
}

/** The names of `files` that wait for a pick, in file order. */
export function waitingFiles(files: LoadedFile[], waiting: ReadonlySet<string>): string[] {
  return files.map((f) => f.name).filter((name) => waiting.has(name));
}

/** The part of `among` with this track name on this channel, when exactly one has it. */
function onlyNamed(among: PartSummary[], name: string, channel: number): PartSummary | undefined {
  const named = among.filter((s) => s.trackName === name && s.part.channel === channel);
  return named.length === 1 ? named[0] : undefined;
}

/**
 * `picked` in `from` carried over to `to` by track name, or `undefined` when a picked part's
 * track has no name, or its name and channel are not one part's in both files.
 */
export function sameTracks(from: PartSummary[], picked: Part[], to: PartSummary[]): Part[] | undefined {
  const carried: Part[] = [];
  for (const part of picked) {
    const name = from.find((s) => samePart(s.part, part))?.trackName;
    if (name === undefined || name === null || onlyNamed(from, name, part.channel) === undefined) return undefined;
    const there = onlyNamed(to, name, part.channel);
    if (there === undefined) return undefined;
    carried.push(there.part);
  }
  return carried.length > 0 ? carried : undefined;
}
