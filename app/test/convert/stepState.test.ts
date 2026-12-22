import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { stepStates, type StepState } from '../../src/convert/stepState';
import { CONVERTER_STEPS, type ConverterStep } from '../../src/locale/docs';
import css from '../../src/index.css?raw';

const CASES: { done: boolean[]; states: StepState[] }[] = [
  { done: [false, false, false], states: ['current', 'later', 'later'] },
  { done: [false, false, true], states: ['current', 'later', 'done'] },
  { done: [false, true, false], states: ['current', 'done', 'later'] },
  { done: [false, true, true], states: ['current', 'done', 'done'] },
  { done: [true, false, false], states: ['done', 'current', 'later'] },
  { done: [true, false, true], states: ['done', 'current', 'done'] },
  { done: [true, true, false], states: ['done', 'done', 'current'] },
  { done: [true, true, true], states: ['done', 'done', 'done'] },
];

/** The steps the static pages list, each with its state; the site's own test holds its pages to the same file. */
const PAGES = JSON.parse(readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'adapters', 'site', 'tests', 'golden', 'step-states.json'),
  'utf8',
)) as Record<string, [ConverterStep, StepState][]>;

const badge = css.slice(css.indexOf('@utility step-badge {'), css.indexOf('\n}\n', css.indexOf('@utility step-badge {')));

describe('stepStates', () => {
  it.each(CASES)('decides $done', ({ done, states }) => {
    const decided = stepStates({ file: done[0], engines: done[1], convert: done[2] });
    expect(CONVERTER_STEPS.map(({ key }) => decided[key])).toEqual(states);
  });

  it.each(Object.entries(PAGES))('agrees with the steps the %s pages list', (_, listed) => {
    const isDone = (step: ConverterStep) => listed.some(([key, state]) => key === step && state === 'done');
    const decided = stepStates({ file: isDone('file'), engines: isDone('engines'), convert: isDone('convert') });
    expect(CONVERTER_STEPS.map(({ key }) => [key, decided[key]])).toEqual(listed);
  });

  it.each([...new Set(CASES.flatMap((c) => c.states))])('dresses the %s badge from the stylesheet', (state) => {
    expect(badge).toContain(`&[data-state='${state}'] {`);
  });
});
