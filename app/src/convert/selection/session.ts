import { CHANNELS } from '../../setup/channel';
import { parseEngineId } from '../../engine/enginePair';
import type { ChannelScope, Engine, EngineId, MissingDrums, OctaveBase, Unrecognized } from '../../engine/midiremap';
import { MISSING_OPTIONS } from '../../setup/missing';
import { UNRECOGNIZED_OPTIONS } from '../../setup/unrecognized';
import { readStored, readStoredStrict, removeStored, writeStored } from '../../browser/storage';
import type { Vocabulary } from '../../engine/canon';
import { knownEdits, parseEdits, parseSrcEdits, type StoredEdits } from '../../setup/overrides';
import type { SetupEvent } from '../../setup/setup';
import { meet } from '../../stats/trouble';
import { sourceOf } from '../../setup/source';
import type { Preselection } from './preselect';

const SESSION_VERSION = 1;

/**
 * The setup a reload brings back: engines, settings and unsaved note edits. An engine not
 * chosen is `null`; it is stored as the empty string, as earlier versions wrote it.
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

function parsed(raw: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;
    const v = value as Record<string, unknown>;
    return v.version === SESSION_VERSION ? v : null;
  } catch {
    return null;
  }
}

function stored(): Record<string, unknown> | null {
  const read = readStoredStrict('session');
  if (read !== 'blocked' && read.value === null) return null;
  const session = read === 'blocked' || read.value === null ? null : parsed(read.value);
  if (session === null) meet('session-unreadable');
  return session;
}

/** A stored field as `parse` reads it, or `none` when it is absent or cannot be read. */
function field<T>(value: unknown, parse: (value: unknown) => T | null, none: T): T {
  if (value === undefined) return none;
  const read = parse(value);
  if (read === null) meet('session-unreadable');
  return read ?? none;
}

const missingOf = (value: unknown): MissingDrums =>
  MISSING_OPTIONS.find((o) => o.value === value)?.value ?? EMPTY_SESSION.missing;

export function loadSession(): Session {
  const v = stored();
  const legacyMissing = missingOf(readStored('missing'));
  if (!v) return { ...EMPTY_SESSION, missing: legacyMissing };
  return {
    src: parseEngineId(v.src),
    tgt: parseEngineId(v.tgt),
    oct: v.oct === 'c1' || v.oct === 'c2' ? v.oct : EMPTY_SESSION.oct,
    channel: CHANNELS.find((c) => c.value === v.channel)?.value ?? EMPTY_SESSION.channel,
    missing: missingOf(v.missing),
    unrecognized: UNRECOGNIZED_OPTIONS.find((o) => o.value === v.unrecognized)?.value ?? EMPTY_SESSION.unrecognized,
    presetId: typeof v.presetId === 'string' ? v.presetId : EMPTY_SESSION.presetId,
    edits: field(v.edits, parseEdits, EMPTY_SESSION.edits),
    srcEdits: field(v.srcEdits, parseSrcEdits, EMPTY_SESSION.srcEdits),
  };
}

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

export function saveSession(session: Session): void {
  const written = { version: SESSION_VERSION, ...session, src: session.src ?? '', tgt: session.tgt ?? '' };
  if (writeStored('session', JSON.stringify(written))) removeStored('missing');
  else meet('session-unsaved');
}
