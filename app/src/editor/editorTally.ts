import type { Canon, Note, Overrides, VoicePlan } from '../engine/midiremap';
import { playedNote } from '../engine/outcome';
import { listProp } from '../stats/stats';
import type { StatEvents } from '../stats/umami';

/** Which of the two ways to pick a target note a pick was made on. */
export type PickVia = 'keyboard' | 'list';

/** How the visitor closed an editing session. */
export type CloseHow = 'done' | 'back' | 'history';

/** What one editing session of the note editor has done so far. */
interface Tally {
  keyboard: number;
  list: number;
  filtered: boolean;
  resets: number;
}

export const EMPTY_TALLY: Tally = { keyboard: 0, list: 0, filtered: false, resets: 0 };

type TallyAction =
  | { type: 'open' }
  | { type: 'pick'; via: PickVia }
  | { type: 'filter' }
  | { type: 'rowReset' };

export function tallyReducer(tally: Tally, action: TallyAction): Tally {
  switch (action.type) {
    case 'open':
      return EMPTY_TALLY;
    case 'pick':
      return { ...tally, [action.via]: tally[action.via] + 1 };
    case 'filter':
      return { ...tally, filtered: true };
    case 'rowReset':
      return { ...tally, resets: tally.resets + 1 };
  }
}

function changedCount<V>(then: Record<string, V>, now: Record<string, V>): number {
  const keys = new Set([...Object.keys(then), ...Object.keys(now)]);
  return [...keys].filter((key) => then[key] !== now[key]).length;
}

/** The fewest moved notes that say something about how far they moved. */
const SHIFT_FROM = 3;

/** One drum whose note or notes changed, and how far it moved: 0 when that has no one answer. */
interface Move {
  drum: Canon;
  by: number;
}

type Row = Pick<VoicePlan, 'canon' | 'srcNotes' | 'outcome'>;

/** The drums whose notes by `notesOf` differ between the rows `then` and `now`. */
function moves(then: Row[], now: Row[], notesOf: (row: Row) => Note[]): Move[] {
  const before = new Map(then.map((row) => [row.canon, notesOf(row)]));
  const after = new Map(now.map((row) => [row.canon, notesOf(row)]));
  return [...new Set([...before.keys(), ...after.keys()])].flatMap((drum) => {
    const [from, to] = [before.get(drum) ?? [], after.get(drum) ?? []];
    if (from.length === to.length && from.every((note) => to.includes(note))) return [];
    return [{ drum, by: from.length === 1 && to.length === 1 ? to[0] - from[0] : 0 }];
  });
}

function targetNotes({ outcome }: Row): Note[] {
  const note = playedNote(outcome);
  return note === null ? [] : [note];
}

function shiftOf(all: Move[]): StatEvents['editor-closed']['shift'] {
  const distances = all.map((m) => m.by).filter((by) => by !== 0);
  if (distances.length < SHIFT_FROM) return undefined;
  const [first] = distances;
  if (distances.some((by) => by !== first)) return 'mixed';
  return Math.abs(first) === 12 || Math.abs(first) === 24 ? 'octave' : 'same';
}

/** The rows of the plan an editing session opened with and those it ends with. */
export interface SessionRows {
  opened: Row[];
  closed: Row[];
}

/** Which drums the visitor moved, and how far. A target counts only with an edit of its own changed, a source with its notes. */
function movedDrums(opening: Overrides, now: Overrides, { opened, closed }: SessionRows): Pick<StatEvents['editor-closed'], 'targetDrums' | 'sourceDrums' | 'shift'> {
  const targets = moves(opened, closed, targetNotes).filter(({ drum }) => opening.edits[drum] !== now.edits[drum]);
  const sources = moves(opened, closed, (row) => row.srcNotes);
  const shift = shiftOf([...targets, ...sources]);
  return {
    ...(targets.length > 0 && { targetDrums: listProp(targets.map((m) => m.drum)) }),
    ...(sources.length > 0 && { sourceDrums: listProp(sources.map((m) => m.drum)) }),
    ...(shift && { shift }),
  };
}

/** The properties of the event that ends a session: what changed since it opened with the edits `opening`, and the tally. */
export function closingProps(
  how: CloseHow | 'left',
  opening: Overrides,
  now: Overrides,
  { keyboard, list, filtered, resets }: Tally,
  rows: SessionRows,
): StatEvents['editor-closed'] {
  return {
    how,
    targets: changedCount(opening.edits, now.edits),
    sources: changedCount(opening.srcEdits, now.srcEdits),
    ...movedDrums(opening, now, rows),
    keyboard,
    list,
    filtered,
    resets,
  };
}
