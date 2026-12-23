import type { Canon, ChannelScope, EngineId, MissingDrums, Note, Overrides, Unrecognized } from '../engine/midiremap';
import { byNote } from '../engine/notes';
import type { Edits, KnownEdits, SrcEdits } from './overrides';
import { sourceOf, type PickVia, type Src } from './source';

/** What is being converted and how: the engines, the settings, the open preset and the note edits. */
export interface Setup {
  src: Src | null;
  tgt: EngineId | null;
  channel: ChannelScope;
  missing: MissingDrums;
  unrecognized: Unrecognized;
  presetId: string | null;
  overrides: Overrides;
}

/** A change of the engines or of a setting: it takes the result on show away, even when it changes nothing. */
export type SelectionEvent
  = | { type: 'chooseSrc'; id: EngineId; via: PickVia }
    | { type: 'chooseTgt'; id: EngineId }
    | { type: 'swap'; via: PickVia }
    | { type: 'loadMapping'; src: EngineId; tgt: EngineId; presetId: string | null; known: KnownEdits }
    | { type: 'setChannel'; channel: ChannelScope }
    | { type: 'setMissing'; missing: MissingDrums }
    | { type: 'setUnrecognized'; unrecognized: Unrecognized };

/** A change the screen converts from at once: a suggestion taken, the pair swapped, a pair it left restored, or missing drums left out. */
export type SwitchEvent = Extract<SelectionEvent, { type: 'chooseSrc' | 'swap' | 'loadMapping' | 'setMissing' }>;

/**
 * A change of the note edits. `defaultNote` is the note the target plays the drum on without an
 * edit, `prevNote` the note the drum is read from now, and `defaultNotes` the notes the source
 * layout has it on.
 */
export type EditEvent
  = | { type: 'setTarget'; canon: Canon; note: Note; defaultNote: Note | null }
    | { type: 'setSource'; canon: Canon; note: Note; prevNote: Note | null; defaultNotes: Note[] }
    | { type: 'assign'; note: Note; canon: Canon }
    | { type: 'unassign'; note: Note }
    | { type: 'resetDrum'; canon: Canon; defaultNotes: Note[] }
    | { type: 'resetEdits' }
    | { type: 'restoreEdits'; known: KnownEdits };

export type SetupEvent
  = | SelectionEvent
    | EditEvent
    | { type: 'preselect'; src: Src | null; tgt: EngineId | null }
    | { type: 'sourceFromLink' }
    | { type: 'setPreset'; presetId: string | null };

export const NO_EDITS: Overrides = { edits: {}, srcEdits: {} };

function without<K extends PropertyKey, V>(record: Record<K, V>, key: K): Record<K, V> {
  const next = { ...record };
  delete next[key];
  return next;
}

function withTarget(edits: Edits, canon: Canon, note: Note, defaultNote: Note | null): Edits {
  return note === defaultNote ? without(edits, canon) : { ...edits, [canon]: note };
}

function withoutCanon(srcEdits: SrcEdits, canon: Canon): SrcEdits {
  return Object.fromEntries(byNote(srcEdits).filter(([, c]) => c !== canon));
}

function withSource(srcEdits: SrcEdits, canon: Canon, note: Note, prevNote: Note | null, defaultNotes: Note[]): SrcEdits {
  const next = withoutCanon(srcEdits, canon);
  if (prevNote !== null && prevNote !== note && srcEdits[prevNote] !== canon) next[prevNote] = null;
  return defaultNotes.includes(note) ? without(next, note) : { ...next, [note]: canon };
}

/** `known` without its count of left-out edits: a result's key is the JSON of these, so the count would make a result look stale. */
const overridesOf = ({ edits, srcEdits }: KnownEdits): Overrides => ({ edits, srcEdits });

const edited = (setup: Setup, change: Partial<Overrides>): Setup => ({ ...setup, overrides: { ...setup.overrides, ...change } });

/** The setup after a change: another pair clears the edits and the open preset, a restored one brings its own. */
export function step(setup: Setup, event: SetupEvent): Setup {
  const { edits, srcEdits } = setup.overrides;
  switch (event.type) {
    case 'chooseSrc':
      return { ...setup, overrides: NO_EDITS, src: { id: event.id, via: event.via }, presetId: null };
    case 'chooseTgt':
      return { ...setup, overrides: NO_EDITS, tgt: event.id, presetId: null };
    case 'swap':
      return { ...setup, overrides: NO_EDITS, src: sourceOf(setup.tgt, event.via), tgt: setup.src?.id ?? null, presetId: null };
    case 'preselect':
      return { ...setup, overrides: NO_EDITS, src: event.src, tgt: event.tgt, presetId: null };
    case 'loadMapping': {
      const { src, tgt, presetId, known } = event;
      return { ...setup, src: { id: src, via: 'picked' }, tgt, presetId, overrides: overridesOf(known) };
    }
    case 'setChannel':
      return { ...setup, channel: event.channel };
    case 'setMissing':
      return { ...setup, missing: event.missing };
    case 'setUnrecognized':
      return { ...setup, unrecognized: event.unrecognized };
    case 'sourceFromLink':
      return { ...setup, src: sourceOf(setup.src?.id ?? null, 'link') };
    case 'setPreset':
      return { ...setup, presetId: event.presetId };
    case 'setTarget':
      return edited(setup, { edits: withTarget(edits, event.canon, event.note, event.defaultNote) });
    case 'setSource':
      return edited(setup, { srcEdits: withSource(srcEdits, event.canon, event.note, event.prevNote, event.defaultNotes) });
    case 'assign':
      return edited(setup, { srcEdits: { ...srcEdits, [event.note]: event.canon } });
    case 'unassign':
      return edited(setup, { srcEdits: without(srcEdits, event.note) });
    case 'resetDrum': {
      const kept = byNote(withoutCanon(srcEdits, event.canon)).filter(([note]) => !event.defaultNotes.includes(note));
      return edited(setup, { edits: without(edits, event.canon), srcEdits: Object.fromEntries(kept) });
    }
    case 'resetEdits':
      return { ...setup, overrides: NO_EDITS };
    case 'restoreEdits':
      return { ...setup, overrides: overridesOf(event.known) };
  }
}
