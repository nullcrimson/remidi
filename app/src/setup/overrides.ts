import type { Vocabulary } from '../engine/canon';
import type { Note, Overrides } from '../engine/midiremap';
import { byNote, parseNote } from '../engine/notes';

export type Edits = Overrides['edits'];
/** Source note → canon it plays, or null when the note is unassigned. */
export type SrcEdits = Overrides['srcEdits'];

/**
 * Note edits as they are stored or read back from a file: the drum keys are text nobody
 * has checked against this version's vocabulary. Only `knownEdits` turns them into edits.
 */
export interface StoredEdits {
  edits: Record<string, Note>;
  srcEdits: Record<Note, string | null>;
}

/**
 * Edits whose drums were checked against the vocabulary, and how many stored edits that
 * left out. Only `knownEdits` makes one, and the setup takes stored edits in no other form.
 */
export type KnownEdits = Overrides & { readonly skipped: number; readonly __brand: 'KnownEdits' };

/** The stored edits whose drums this version knows, and how many were left out. */
export function knownEdits(stored: StoredEdits, vocabulary: Vocabulary): KnownEdits {
  const edits: Edits = {};
  const srcEdits: SrcEdits = {};
  let skipped = 0;
  for (const [key, note] of Object.entries(stored.edits)) {
    const canon = vocabulary.get(key);
    if (canon === undefined) skipped += 1;
    else edits[canon] = note;
  }
  for (const [note, key] of byNote(stored.srcEdits)) {
    const canon = key === null ? null : vocabulary.get(key);
    if (canon === undefined) skipped += 1;
    else srcEdits[note] = canon;
  }
  return { edits, srcEdits, skipped } as KnownEdits;
}

/** The stored edits `knownEdits` leaves out. */
export function unknownEdits(stored: StoredEdits, vocabulary: Vocabulary): StoredEdits {
  return {
    edits: Object.fromEntries(Object.entries(stored.edits).filter(([key]) => !vocabulary.has(key))),
    srcEdits: Object.fromEntries(byNote(stored.srcEdits).filter(([, key]) => key !== null && !vocabulary.has(key))),
  };
}

/** What could be read of a stored record, and whether that is the whole of it. */
export interface Read<T> {
  read: T;
  whole: boolean;
}

function readRecord<V>(value: unknown, entry: (key: string, value: unknown) => [PropertyKey, V] | null): Read<Record<PropertyKey, V>> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return { read: {}, whole: false };
  const entries = Object.entries(value).map(([key, raw]) => entry(key, raw));
  const read = Object.fromEntries(entries.filter((e) => e !== null)) as Record<PropertyKey, V>;
  return { read, whole: Object.keys(read).length === entries.length };
}

/** Reads stored target edits, those it cannot read left out. */
export function readEdits(value: unknown): Read<StoredEdits['edits']> {
  return readRecord(value, (drum, raw) => {
    const note = parseNote(raw);
    return note === null ? null : [drum, note];
  });
}

/** Reads stored source edits, those it cannot read left out; the first releases stored none. */
export function readSrcEdits(value: unknown): Read<StoredEdits['srcEdits']> {
  if (value === undefined) return { read: {}, whole: true };
  return readRecord(value, (key, drum) => {
    const note = parseNote(Number(key));
    return note === null || (typeof drum !== 'string' && drum !== null) ? null : [note, drum];
  });
}

const wholeOnly = <T>({ read, whole }: Read<T>): T | null => (whole ? read : null);

export const parseEdits = (value: unknown) => wholeOnly(readEdits(value));

export const parseSrcEdits = (value: unknown) => wholeOnly(readSrcEdits(value));

function sameRecord(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => k in b && a[k] === b[k]);
}

/** How many note edits `edits` holds, target and source together. */
export function editCount({ edits, srcEdits }: StoredEdits): number {
  return Object.keys(edits).length + Object.keys(srcEdits).length;
}

/** Whether two sets of note edits change the same drums the same way. */
export function sameEdits(a: StoredEdits, b: StoredEdits): boolean {
  return sameRecord(a.edits, b.edits) && sameRecord(a.srcEdits, b.srcEdits);
}
