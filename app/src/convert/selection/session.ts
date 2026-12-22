import { CHANNELS } from '../../setup/channel';
import { parseEngineId } from '../../engine/enginePair';
import type { ChannelScope, Engine, EngineId, MissingDrums, OctaveBase, Unrecognized } from '../../engine/midiremap';
import { MISSING_OPTIONS } from '../../setup/missing';
import { UNRECOGNIZED_OPTIONS } from '../../setup/unrecognized';
import { readStored, removeStored, writeStored } from '../../browser/storage';
import type { Vocabulary } from '../../engine/canon';
import { knownEdits, parseEdits, parseSrcEdits, type StoredEdits } from '../../setup/overrides';
import type { SetupEvent } from '../../setup/setup';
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

function stored(): Record<string, unknown> | null {
  const raw = readStored('session');
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const v = parsed as Record<string, unknown>;
    return v.version === SESSION_VERSION ? v : null;
  } catch {
    return null;
  }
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
    edits: parseEdits(v.edits) ?? EMPTY_SESSION.edits,
    srcEdits: parseSrcEdits(v.srcEdits) ?? EMPTY_SESSION.srcEdits,
  };
}

/**
 * The changes that bring `session` back once the engines are listed: a link's engines win over the
 * stored ones, an engine this version no longer lists is dropped, and the edits and the preset come back
 * only with the stored pair.
 */
export function restored(session: Session, link: Preselection | null, engines: Engine[], vocabulary: Vocabulary): SetupEvent[] {
  const known = new Set(engines.map((e) => e.id));
  const keep = (id: EngineId | null) => (id !== null && known.has(id) ? id : null);
  let src = link?.src ?? keep(session.src);
  let tgt = link?.tgt ?? keep(session.tgt);
  if (src === tgt) {
    if (link?.src) tgt = null;
    else src = null;
  }
  if (src !== session.src || tgt !== session.tgt) {
    return [{ type: 'preselect', src: sourceOf(src, link?.src ? 'link' : 'restored'), tgt }];
  }
  const edits: SetupEvent = { type: 'restoreEdits', known: knownEdits(session, vocabulary) };
  return link?.src ? [{ type: 'sourceFromLink' }, edits] : [edits];
}

export function saveSession(session: Session): void {
  const written = { version: SESSION_VERSION, ...session, src: session.src ?? '', tgt: session.tgt ?? '' };
  if (writeStored('session', JSON.stringify(written))) removeStored('missing');
}
