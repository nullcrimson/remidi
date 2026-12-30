import { useSyncExternalStore } from 'react';
import { CHANNELS } from '../../setup/channel';
import { parseEngineId } from '../../engine/enginePair';
import type { ChannelScope, Engine, EngineId, MissingDrums, OctaveBase, Unrecognized } from '../../engine/midiremap';
import { MISSING_OPTIONS } from '../../setup/missing';
import { UNRECOGNIZED_OPTIONS } from '../../setup/unrecognized';
import { quarantine } from '../../browser/quarantine';
import { entry, keepInEntry } from '../../browser/entry';
import { millis } from '../../browser/time';
import { readStored, readStoredStrict, removeStored, writeStored } from '../../browser/storage';
import type { Vocabulary } from '../../engine/canon';
import { knownEdits, readEdits, readSrcEdits, type StoredEdits } from '../../setup/overrides';
import type { SetupEvent } from '../../setup/setup';
import { meet } from '../../stats/trouble';
import { sourceOf } from '../../setup/source';
import type { Preselection } from './preselect';

const SESSION_VERSION = 1;

/**
 * The setup a reload brings back: engines, settings and unsaved note edits. An engine not
 * chosen is `null`; it is stored as the empty string, as earlier versions wrote it. It is kept
 * twice: in the history entry, which a reload and Back return to whatever other tabs and pages
 * did, and in the storage all tabs share, where the next visit starts.
 */
export interface Session extends StoredEdits {
  src: EngineId | null;
  tgt: EngineId | null;
  oct: OctaveBase;
  channel: ChannelScope;
  missing: MissingDrums;
  unrecognized: Unrecognized;
  presetId: string | null;
}

export const EMPTY_SESSION: Session = {
  src: null,
  tgt: null,
  oct: 'c1',
  channel: 'auto',
  missing: 'nearest',
  unrecognized: 'remove',
  presetId: null,
  edits: {},
  srcEdits: {},
};

/** The fields of a stored session and its edits, or null when it cannot be read; `whole` is false when an edit was left out. */
function parsed(raw: string): { fields: Record<string, unknown>; edits: StoredEdits; whole: boolean } | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;
    const fields = value as Record<string, unknown>;
    if (fields.version !== SESSION_VERSION) return null;
    const edits = readEdits(fields.edits === undefined ? {} : fields.edits);
    const srcEdits = readSrcEdits(fields.srcEdits);
    return { fields, edits: { edits: edits.read, srcEdits: srcEdits.read }, whole: edits.whole && srcEdits.whole };
  } catch {
    return null;
  }
}

function read(raw: string | null | 'blocked' | undefined): ReturnType<typeof parsed> {
  if (raw === null || raw === undefined) return null;
  const session = raw === 'blocked' ? null : parsed(raw);
  if (!session?.whole) meet('session-unreadable');
  return session;
}

function shared(): string | null | 'blocked' {
  const found = readStoredStrict('session');
  return found === 'blocked' ? found : found.value;
}

const missingOf = (value: unknown): MissingDrums =>
  MISSING_OPTIONS.find((o) => o.value === value)?.value ?? EMPTY_SESSION.missing;

/** Whether this history entry was left with a session: the browser brought the page back. */
export const entryHasSession = (): boolean => entry().session !== undefined;

/** The session this history entry was left with, else the one any page kept last. */
export function loadSession(): Session {
  const session = read(entry().session) ?? read(shared());
  if (session === null) return { ...EMPTY_SESSION, missing: missingOf(readStored('missing')) };
  const v = session.fields;
  return {
    src: parseEngineId(v.src),
    tgt: parseEngineId(v.tgt),
    oct: v.oct === 'c1' || v.oct === 'c2' ? v.oct : EMPTY_SESSION.oct,
    channel: CHANNELS.find((c) => c.value === v.channel)?.value ?? EMPTY_SESSION.channel,
    missing: missingOf(v.missing),
    unrecognized: UNRECOGNIZED_OPTIONS.find((o) => o.value === v.unrecognized)?.value ?? EMPTY_SESSION.unrecognized,
    presetId: typeof v.presetId === 'string' ? v.presetId : EMPTY_SESSION.presetId,
    ...session.edits,
  };
}

const serialized = (session: Session): string =>
  JSON.stringify({ version: SESSION_VERSION, ...session, src: session.src ?? '', tgt: session.tgt ?? '' });

/**
 * The changes that bring `session` back once the engines are listed: a link's engines win over the
 * stored ones, an engine this version no longer lists is dropped, and the edits and the preset come back
 * only with the stored pair.
 */
export function restored(session: Session, link: Preselection | null, engines: Engine[], vocabulary: Vocabulary): SetupEvent[] {
  const listed = new Set(engines.map((e) => e.id));
  const keep = (id: EngineId | null) => (id !== null && listed.has(id) ? id : null);
  let src = link?.src ?? keep(session.src);
  let tgt = link?.tgt ?? keep(session.tgt);
  if (src === tgt) {
    if (link?.src) tgt = null;
    else src = null;
  }
  if (src !== session.src || tgt !== session.tgt) {
    return [{ type: 'preselect', src: sourceOf(src, link?.src ? 'link' : 'restored'), tgt }];
  }
  const known = knownEdits(session, vocabulary);
  if (known.skipped > 0) meet('edits-dropped');
  const edits: SetupEvent = { type: 'restoreEdits', known };
  return link?.src ? [{ type: 'sourceFromLink' }, edits] : [edits];
}

/** The engines and drums this version knows. */
export interface Known {
  engines: Engine[];
  vocabulary: Vocabulary;
}

/** Whether this version knows everything `raw` holds, so that nothing is lost when another session takes its place. */
function knownWhole(raw: string, { engines, vocabulary }: Known): boolean {
  const session = parsed(raw);
  if (!session?.whole || knownEdits(session.edits, vocabulary).skipped > 0) return false;
  const { src, tgt, oct, channel, missing, unrecognized, presetId } = session.fields;
  const among = (value: unknown, values: readonly unknown[]) => value === undefined || values.includes(value);
  const listed = ['', ...engines.map((e) => e.id)];
  return among(src, listed)
    && among(tgt, listed)
    && among(oct, ['c1', 'c2'])
    && among(channel, CHANNELS.map((c) => c.value))
    && among(missing, MISSING_OPTIONS.map((o) => o.value))
    && among(unrecognized, UNRECOGNIZED_OPTIONS.map((o) => o.value))
    && (typeof presetId === 'string' || among(presetId, [null]))
    && Object.keys(session.fields).every((field) => field === 'version' || Object.hasOwn(EMPTY_SESSION, field));
}

let kept = true;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Whether a reload brings back the session saved last. */
export const useSessionKept = (): boolean => useSyncExternalStore(subscribe, () => kept);

const RETRY = millis(1000);
let retry: number | undefined;

/** Keeps `text` in the history entry, and tries again until the browser takes it: a reload would bring back the older one. */
function keepInPage(text: string, mayReplace: (before: string | undefined) => boolean): void {
  window.clearTimeout(retry);
  kept = mayReplace(entry().session) && keepInEntry(text);
  if (!kept) retry = window.setTimeout(() => keepInPage(text, mayReplace), RETRY);
  listeners.forEach((listener) => listener());
}

/** Keeps the session in the history entry and for the next visit; one that is not `known` whole is set aside first, or stays. */
export function saveSession(session: Session, known: Known): void {
  const text = serialized(session);
  const mayReplace = (before: string | null | undefined) =>
    before === null || before === undefined || before === text || knownWhole(before, known) || quarantine([before]);
  keepInPage(text, mayReplace);
  const before = shared();
  if (before !== 'blocked' && mayReplace(before) && writeStored('session', text)) removeStored('missing');
  else meet('session-unsaved');
}
