import { describe, expect, it } from 'vitest';
import type { Offered } from '../../../src/convert/source/sourceOffer';
import { sourceSurface } from '../../../src/convert/source/sourceSurface';
import type { Conv, ResultFile } from '../../../src/convert/run/useConverter';
import type { QuestionState } from '../../../src/convert/source/useSourceQuestion';
import { enginePair, typed } from '../../typed';

const OFFERED = typed<Offered>({ kind: 'suggest', missing: 3, hits: 10, engine: 'ggd_mm', recognized: 10, ask: 'kick', source: 'ggd_invasion' });
const RESULT = typed<ResultFile>({ name: 'a-ezd.mid', url: 'blob:a', bytes: new Uint8Array(), report: { unmappedSource: {}, fallbackUsed: {}, dropped: {}, untouched: 0, converted: 1, merged: 0, read: 1, lost: 0 }, damage: [], input: { name: 'a.mid', bytes: new Uint8Array() }, picked: [], offers: [] });
const DONE: Conv = { kind: 'done', pair: enginePair('ggd_invasion', 'ezdrummer'), results: [RESULT], failures: [], heavy: false };
const IDLE: Conv = { kind: 'idle' };

const offer = (kind: Exclude<QuestionState['kind'], 'none'>): QuestionState => ({ kind, offered: OFFERED });
const NONE: QuestionState = { kind: 'none' };

describe('sourceSurface', () => {
  it('shows the notice, with what is offered, while something is offered', () => {
    expect(sourceSurface(IDLE, offer('offered'))).toEqual({ kind: 'notice', offered: OFFERED });
  });

  it('shows the notice, with what is offered, while Convert would ask and the question is not open', () => {
    expect(sourceSurface(IDLE, offer('due'))).toEqual({ kind: 'notice', offered: OFFERED });
  });

  it('shows the question, and not the notice, while the question is open', () => {
    expect(sourceSurface(IDLE, offer('open'))).toEqual({ kind: 'question', offered: OFFERED });
  });

  it('shows nothing while setting up when nothing is offered', () => {
    expect(sourceSurface(IDLE, NONE)).toEqual({ kind: 'none' });
  });

  it('shows nothing once a file is converted, whatever is offered or open', () => {
    expect(sourceSurface(DONE, offer('open'))).toEqual({ kind: 'none' });
  });

  it('treats a run that converted no file as still setting up', () => {
    expect(sourceSurface({ ...DONE, results: [] }, offer('offered'))).toEqual({ kind: 'notice', offered: OFFERED });
  });
});
