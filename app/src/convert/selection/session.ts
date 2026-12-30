import { useSyncExternalStore } from 'react';
import { CHANNELS } from '../../setup/channel';
import { parseEngineId } from '../../engine/enginePair';
import type { ChannelScope, Engine, EngineId, MissingDrums, OctaveBase, Unrecognized } from '../../engine/midiremap';
import { MISSING_OPTIONS } from '../../setup/missing';
import { UNRECOGNIZED_OPTIONS } from '../../setup/unrecognized';
import { quarantine } from '../../browser/quarantine';
import { readStored, readStoredStrict, removeStored, writeStored, type StorageArea } from '../../browser/storage';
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
 * twice: for the tab, so that tabs do not undo each other's, and for good, where a new tab starts.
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

function stored(area: StorageArea): ReturnType<typeof parsed> {
  const read = readStoredStrict('session', area);
  if (read !== 'blocked' && read.value === null) return null;
  const session = read === 'blocked' || read.value === null ? null : parsed(read.value);
  if (!session?.whole) meet('session-unreadable');
  return session;
}

const missingOf = (value: unknown): MissingDrums =>
  MISSING_OPTIONS.find((o) => o.value === value)?.value ?? EMPTY_SESSION.missing;

/** Whether this tab kept a session of its own. */
export const tabHasSession = (): boolean => readStored('session', 'session') !== null;

/** The session this tab kept, else the one any tab kept last. */
export function loadSession(): Session {
  const session = stored('session') ?? stored('local');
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
 * only with the stored pair. A session of which an engine or a drum is unknown is set aside.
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
    if ([session.src, session.tgt].some((id) => id !== null && !listed.has(id))) quarantine([serialized(session)]);
    return [{ type: 'preselect', src: sourceOf(src, link?.src ? 'link' : 'restored'), tgt }];
  }
  const known = knownEdits(session, vocabulary);
  if (known.skipped > 0) {
    meet('edits-dropped');
    quarantine([serialized(session)]);
  }
  const edits: SetupEvent = { type: 'restoreEdits', known };
  return link?.src ? [{ type: 'sourceFromLink' }, edits] : [edits];
}

/** Writes `text` in place of the session kept in `area`; one that cannot be read whole is set aside first, or stays. */
function replaced(text: string, area: StorageArea): boolean {
  const before = readStoredStrict('session', area);
  if (before === 'blocked') return false;
  if (before.value !== null && !parsed(before.value)?.whole && !quarantine([before.value])) return false;
  return writeStored('session', text, area);
}

let kept = true;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Whether a reload of this tab brings back the session saved last. */
export const useSessionKept = (): boolean => useSyncExternalStore(subscribe, () => kept);

export function saveSession(session: Session): void {
  const text = serialized(session);
  const own = replaced(text, 'session');
  if (!own) removeStored('session', 'session');
  const shared = replaced(text, 'local');
  if (shared) removeStored('missing');
  else meet('session-unsaved');
  kept = own || shared;
  listeners.forEach((listener) => listener());
}
