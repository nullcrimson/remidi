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
  edits: { 'kick.main': 35 },
  srcEdits: { 24: 'snare1.hit' },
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
    const { edits, srcEdits } = step(restored, event);
    expect({ edits, srcEdits }).toEqual(NONE);
  });

  it('are the loaded mapping’s after one is loaded', () => {
    const known = knownEdits({ edits: { 'snare1.hit': note(40) }, srcEdits: { [note(60)]: 'snare1.hit' } }, new Map([['snare1.hit', canon('snare1.hit')]]));
    const { edits, srcEdits } = step(restored, { type: 'loadMapping', src: engineId('a'), tgt: engineId('b'), presetId: 'p1', known });
    expect({ edits, srcEdits }).toEqual({ edits: { 'snare1.hit': 40 }, srcEdits: { 60: 'snare1.hit' } });
  });

  it.each<SelectionEvent>([
    { type: 'setChannel', channel: '10' },
    { type: 'setMissing', missing: 'drop' },
  ])('stay when a setting changes ($type)', (event) => {
    const { edits, srcEdits } = step(restored, event);
    expect([edits, srcEdits]).toEqual([restored.edits, restored.srcEdits]);
  });
});
