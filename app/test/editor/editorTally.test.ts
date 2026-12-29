import { describe, expect, it } from 'vitest';
import { closingProps, EMPTY_TALLY, tallyReducer, type SessionRows } from '../../src/editor/editorTally';
import { typed } from '../typed';
import type { Overrides } from '../../src/engine/midiremap';

const NO_EDITS: Overrides = { edits: {}, srcEdits: {} };

type Kit = Record<string, { from: number[]; to: number | null }>;

const KIT: Kit = {
  'kick.main': { from: [24], to: 36 },
  'snare1.hit': { from: [26], to: 38 },
  'tom.1.hit': { from: [41], to: 48 },
  'crash.1.hit': { from: [49, 57], to: 55 },
  'china.1.hit': { from: [52], to: null },
};

const rowsOf = (kit: Kit) => Object.entries(kit).map(([canon, { from, to }]) => ({
  canon,
  srcNotes: from,
  outcome: to === null ? { status: 'dropped' as const } : { status: 'direct' as const, note: to },
}));

/** A session that opened on `then` and closed on `now`. */
const session = (then: Kit, now: Kit) => typed<SessionRows>({ opened: rowsOf(then), closed: rowsOf(now) } as never);

const SAME = session(KIT, KIT);

describe('tallyReducer', () => {
  it('starts every session with no counts', () => {
    const used = tallyReducer(tallyReducer(EMPTY_TALLY, { type: 'filter' }), { type: 'rowReset' });
    expect(tallyReducer(used, { type: 'open' })).toEqual(EMPTY_TALLY);
  });

  it('counts a pick on the keyboard apart from one in the list', () => {
    const tally = [{ type: 'pick', via: 'keyboard' }, { type: 'pick', via: 'list' }, { type: 'pick', via: 'keyboard' }] as const;
    expect(tally.reduce(tallyReducer, EMPTY_TALLY)).toMatchObject({ keyboard: 2, list: 1, filtered: false, resets: 0 });
  });

  it('notes that a filter was used', () => {
    expect(tallyReducer(EMPTY_TALLY, { type: 'filter' }).filtered).toBe(true);
  });

  it('keeps a filter used once as used', () => {
    expect(tallyReducer(tallyReducer(EMPTY_TALLY, { type: 'filter' }), { type: 'filter' }).filtered).toBe(true);
  });

  it('counts each row reset', () => {
    expect(tallyReducer(tallyReducer(EMPTY_TALLY, { type: 'rowReset' }), { type: 'rowReset' }).resets).toBe(2);
  });

  it('does not change the tally it was given', () => {
    tallyReducer(EMPTY_TALLY, { type: 'rowReset' });
    expect(EMPTY_TALLY).toEqual({ keyboard: 0, list: 0, filtered: false, resets: 0 });
  });
});

describe('closingProps', () => {
  const opened = typed<Overrides>({ edits: { 'kick.main': 40 }, srcEdits: { 24: 'kick.main' } });

  it('counts no target edit when nothing changed after opening a preset with edits', () => {
    expect(closingProps('done', opened, opened, EMPTY_TALLY, SAME).targets).toBe(0);
  });

  it('counts no source edit when nothing changed after opening a preset with edits', () => {
    expect(closingProps('done', opened, opened, EMPTY_TALLY, SAME).sources).toBe(0);
  });

  it('counts a target edit added since opening', () => {
    const now = typed<Overrides>({ edits: { 'kick.main': 40, 'snare1.hit': 41 }, srcEdits: opened.srcEdits });
    expect(closingProps('done', opened, now, EMPTY_TALLY, SAME).targets).toBe(1);
  });

  it('counts a target edit changed since opening', () => {
    const now = typed<Overrides>({ edits: { 'kick.main': 41 }, srcEdits: opened.srcEdits });
    expect(closingProps('done', opened, now, EMPTY_TALLY, SAME).targets).toBe(1);
  });

  it('counts a target edit removed since opening', () => {
    expect(closingProps('done', opened, NO_EDITS, EMPTY_TALLY, SAME).targets).toBe(1);
  });

  it('counts a source edit added since opening', () => {
    const now = typed<Overrides>({ edits: opened.edits, srcEdits: { 24: 'kick.main', 26: null } });
    expect(closingProps('done', opened, now, EMPTY_TALLY, SAME).sources).toBe(1);
  });

  it('counts a source edit changed since opening', () => {
    const now = typed<Overrides>({ edits: opened.edits, srcEdits: { 24: 'snare1.hit' } });
    expect(closingProps('done', opened, now, EMPTY_TALLY, SAME).sources).toBe(1);
  });

  it('counts a source edit removed since opening', () => {
    expect(closingProps('done', opened, NO_EDITS, EMPTY_TALLY, SAME).sources).toBe(1);
  });

  it('carries how the session closed', () => {
    expect(closingProps('history', NO_EDITS, NO_EDITS, EMPTY_TALLY, SAME).how).toBe('history');
  });

  it('carries the tally', () => {
    expect(closingProps('back', NO_EDITS, NO_EDITS, { ...EMPTY_TALLY, keyboard: 3, list: 1, filtered: true, resets: 2 }, SAME)).toEqual({
      how: 'back',
      targets: 0,
      sources: 0,
      keyboard: 3,
      list: 1,
      filtered: true,
      resets: 2,
    });
  });

  /** What closing sends after the targets of `to` were picked in a session that opened on `then`. */
  const targets = (to: Record<string, number | null>, then: Kit = KIT) => {
    const now = { ...then, ...Object.fromEntries(Object.entries(to).map(([canon, note]) => [canon, { ...then[canon], to: note }])) };
    return closingProps('done', NO_EDITS, typed<Overrides>({ edits: to as Record<string, number>, srcEdits: {} }), EMPTY_TALLY, session(then, now));
  };
  /** What closing sends after drums got the source notes of `from`. */
  const sources = (from: Record<string, number[]>, then: Kit = KIT) => {
    const now = { ...then, ...Object.fromEntries(Object.entries(from).map(([canon, notes]) => [canon, { ...then[canon], from: notes }])) };
    return closingProps('done', NO_EDITS, NO_EDITS, EMPTY_TALLY, session(then, now));
  };

  it('names the drums whose target changed', () => {
    expect(targets({ 'kick.main': 40, 'china.1.hit': 52 }).targetDrums).toBe('kick.main,china.1.hit');
  });

  it('leaves out a drum that only followed the edit of another', () => {
    const now: Kit = { ...KIT, 'kick.main': { from: [24], to: 40 }, 'tom.1.hit': { from: [41], to: 40 } };
    const props = closingProps('done', NO_EDITS, typed<Overrides>({ edits: { 'kick.main': 40 }, srcEdits: {} }), EMPTY_TALLY, session(KIT, now));
    expect(props.targetDrums).toBe('kick.main');
  });

  it('names both drums when one takes the source note of another', () => {
    expect(sources({ 'kick.main': [26], 'snare1.hit': [] }).sourceDrums).toBe('kick.main,snare1.hit');
  });

  it('names no drum when nothing changed since a preset was opened', () => {
    const props = closingProps('done', opened, opened, EMPTY_TALLY, SAME);
    expect(props).not.toHaveProperty('targetDrums');
    expect(props).not.toHaveProperty('sourceDrums');
    expect(props).not.toHaveProperty('shift');
  });

  it('calls three targets moved up twelve notes an octave', () => {
    expect(targets({ 'kick.main': 48, 'snare1.hit': 50, 'tom.1.hit': 60 }).shift).toBe('octave');
  });

  it('calls three sources moved down two octaves an octave', () => {
    expect(sources({ 'kick.main': [0], 'snare1.hit': [2], 'tom.1.hit': [17] }).shift).toBe('octave');
  });

  it('calls the same other distance the same', () => {
    expect(targets({ 'kick.main': 37, 'snare1.hit': 39, 'tom.1.hit': 49 }).shift).toBe('same');
  });

  it('calls an octave up and an octave down mixed', () => {
    expect(targets({ 'kick.main': 48, 'snare1.hit': 50, 'tom.1.hit': 36 }).shift).toBe('mixed');
  });

  it('measures sources from where they were when the editor opened', () => {
    const moved: Kit = { ...KIT, 'kick.main': { from: [35], to: 36 }, 'snare1.hit': { from: [37], to: 38 }, 'tom.1.hit': { from: [52], to: 48 } };
    expect(sources({ 'kick.main': [36], 'snare1.hit': [38], 'tom.1.hit': [53] }, moved).shift).toBe('same');
  });

  it('measures the way back when moved targets are reset', () => {
    const moved: Kit = { ...KIT, 'kick.main': { from: [24], to: 48 }, 'snare1.hit': { from: [26], to: 50 }, 'tom.1.hit': { from: [41], to: 60 } };
    const from = typed<Overrides>({ edits: { 'kick.main': 48, 'snare1.hit': 50, 'tom.1.hit': 60 }, srcEdits: {} });
    expect(closingProps('done', from, NO_EDITS, EMPTY_TALLY, session(moved, KIT)).shift).toBe('octave');
  });

  it('says nothing about the distance of fewer than three moves', () => {
    expect(targets({ 'kick.main': 48, 'snare1.hit': 50, 'china.1.hit': 60 })).not.toHaveProperty('shift');
  });

  it('counts no distance for a drum that plays from more notes, before or after', () => {
    expect(sources({ 'kick.main': [24, 12], 'snare1.hit': [26, 14], 'tom.1.hit': [41, 29] })).not.toHaveProperty('shift');
    expect(sources({ 'kick.main': [12], 'snare1.hit': [14], 'crash.1.hit': [37] })).not.toHaveProperty('shift');
  });
});
