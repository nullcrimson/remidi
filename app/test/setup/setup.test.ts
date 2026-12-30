import { describe, expect, it } from 'vitest';
import { knownEdits } from '../../src/setup/overrides';
import { step, type SelectionEvent, type Setup, type SetupEvent } from '../../src/setup/setup';
import { canon, engineId, note, typed } from '../typed';

const restored = typed<Setup>({
  src: { id: 'ggd_invasion', via: 'restored' },
  tgt: 'ezdrummer',
  channel: 'auto',
  missing: 'nearest',
  unrecognized: 'remove',
  presetId: null,
  overrides: { edits: { 'kick.main': 35 }, srcEdits: { 24: 'snare1.hit' } },
});

const NONE = { edits: {}, srcEdits: {} };

describe('the source and how it came to be', () => {
  it('is picked after a swap', () => {
    expect(step(restored, { type: 'swap', via: 'picked' }).src).toEqual({ id: 'ezdrummer', via: 'picked' });
  });

  it('is suggested after a swap the done card offered, with what it left behind', () => {
    const from = { pair: { src: engineId('ggd_invasion'), tgt: engineId('ezdrummer') }, overrides: NONE, presetId: null };
    const next = step(restored, { type: 'swap', via: { kind: 'suggested', from } });
    expect(next.src).toEqual({ id: 'ezdrummer', via: { kind: 'suggested', from } });
  });

  it('is picked after a mapping is loaded', () => {
    const known = knownEdits(NONE, new Map());
    const next = step(restored, { type: 'loadMapping', src: engineId('ssd5'), tgt: engineId('ezdrummer'), presetId: null, known });
    expect(next.src).toEqual({ id: 'ssd5', via: 'picked' });
  });

  it('comes from the link when the link names the source it already is', () => {
    expect(step(restored, { type: 'sourceFromLink' }).src).toEqual({ id: 'ggd_invasion', via: 'link' });
  });

  it('stays none when a link is marked without a source', () => {
    expect(step({ ...restored, src: null }, { type: 'sourceFromLink' }).src).toBeNull();
  });
});

describe('the note edits', () => {
  it.each<SetupEvent>([
    { type: 'chooseSrc', id: engineId('ezdrummer'), via: 'picked' },
    { type: 'chooseTgt', id: engineId('ezdrummer') },
    { type: 'swap', via: 'picked' },
    { type: 'preselect', src: { id: engineId('a'), via: 'link' }, tgt: engineId('b') },
  ])('go when another pair is chosen ($type)', (event) => {
    expect(step(restored, event).overrides).toEqual(NONE);
  });

  it('are the loaded mapping’s after one is loaded', () => {
    const known = knownEdits({ edits: { 'snare1.hit': note(40) }, srcEdits: { [note(60)]: 'snare1.hit' } }, new Map([['snare1.hit', canon('snare1.hit')]]));
    const { overrides } = step(restored, { type: 'loadMapping', src: engineId('a'), tgt: engineId('b'), presetId: 'p1', known });
    expect(overrides).toEqual({ edits: { 'snare1.hit': 40 }, srcEdits: { 60: 'snare1.hit' } });
  });

  it.each<SelectionEvent>([
    { type: 'setChannel', channel: '10' },
    { type: 'setMissing', missing: 'drop' },
  ])('stay when a setting changes ($type)', (event) => {
    expect(step(restored, event).overrides).toEqual(restored.overrides);
  });
});

describe('a source edit', () => {
  const [KICK, SNARE, GHOST] = ['kick.main', 'snare1.hit', 'snare1.ghost'].map(canon);
  const layout = new Map([[note(24), KICK], [note(25), SNARE]]);
  const from = (overrides: Setup['overrides']) => ({ ...restored, overrides });

  it('that gives a note the drum it has anyway is none', () => {
    const assign = { type: 'assign', note: note(24), canon: KICK, layout } as const;
    expect(step(from(NONE), assign).overrides).toEqual(NONE);
    expect(step(from(typed<Setup['overrides']>({ edits: {}, srcEdits: { 24: GHOST } })), assign).overrides).toEqual(NONE);
  });

  it.each<[string, SetupEvent]>([
    ['cleared', { type: 'unassign', note: note(60), layout }],
    ['given to another drum', { type: 'assign', note: note(60), canon: SNARE, layout }],
    ['taken as the note of another drum', { type: 'setSource', note: note(60), canon: SNARE, prevNote: note(25), layout }],
  ])('%s takes the target edit of a drum that has no note left', (_, event) => {
    const { edits } = step(from(typed<Setup['overrides']>({ edits: { [KICK]: 35, [GHOST]: 40 }, srcEdits: { 60: GHOST } })), event).overrides;
    expect(edits).toEqual({ [KICK]: 35 });
  });

  it('cleared leaves the target edit of a drum another note plays', () => {
    const overrides = typed<Setup['overrides']>({ edits: { [KICK]: 35, [GHOST]: 40 }, srcEdits: { 60: GHOST, 61: GHOST, 62: KICK } });
    const cleared = step(from(overrides), { type: 'unassign', note: note(60), layout });
    expect(step(cleared, { type: 'unassign', note: note(62), layout }).overrides).toEqual({ edits: overrides.edits, srcEdits: { 61: GHOST } });
  });

  it('goes with the drum it was taken from once that is reset, and so does the target edit it leaves', () => {
    const overrides = typed<Setup['overrides']>({ edits: { [GHOST]: 40 }, srcEdits: { 24: GHOST } });
    expect(step(from(overrides), { type: 'resetDrum', canon: KICK, layout }).overrides).toEqual(NONE);
  });
});
