import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as stub from './stubs/wasm';
import { ask, convertMyKit, convertsWithUnrecognized, convertTheOtherWay, fitsTheTargetAndAsks, fitsThatAsk, SOURCE_ENGINES } from './sourceAdviceSteps';
import { addMidi, convertButton, pickEngines, startApp } from './eventSteps';
import { fakeUmami, sentBy } from './umami';

const umami = fakeUmami();
const sent = sentBy(umami);
const converted = (what: object) => ['converted', expect.objectContaining(what)];
const press = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));
const events = (count: number) => vi.waitFor(() => expect(umami).toHaveBeenCalledTimes(count));

beforeEach(() => {
  vi.mocked(stub.engine_catalog).mockReturnValue(SOURCE_ENGINES);
});

describe('the events of the done card when the source may be wrong', () => {
  beforeEach(convertsWithUnrecognized);

  it('tell a conversion from the suggestion, without preset or edits, and the way back to them', async () => {
    await convertMyKit();
    sent();
    await press('Convert again from GGD Modern & Massive');
    await events(2);
    expect(sent()).toEqual([
      ['source-suggestion-used', { engine: 'ggd_mm', where: 'done' }],
      converted({ from: 'ggd_mm', preset: false, edited: false, via: 'suggested', closer: '' }),
    ]);
    await press('Back to GGD Invasion');
    await events(2);
    expect(sent()).toEqual([['source-reverted'], converted({ from: 'ggd_invasion', preset: true, edited: true, via: 'picked' })]);
  });

  it('tell a conversion the other way', async () => {
    await convertTheOtherWay();
    expect(sent().slice(-2)).toEqual([['engines-swapped', { where: 'done' }], converted({ from: 'ezdrummer', to: 'ggd_invasion' })]);
  });
});

describe('the events of the question before converting', () => {
  const ASKED = ['source-asked', { missed: 'under50', engine: 'ggd_mm', via: 'picked' }];

  beforeEach(fitsThatAsk);

  it('tell the question, that it was dismissed, and a conversion anyway', async () => {
    await ask();
    expect(sent().slice(3)).toEqual([ASKED]);
    await userEvent.keyboard('{Escape}');
    expect(sent()).toEqual([['source-answered', { answer: 'dismissed' }]]);
    await userEvent.click(convertButton());
    await press('Convert anyway');
    await events(3);
    expect(sent()).toEqual([ASKED, ['source-answered', { answer: 'anyway' }], converted({ from: 'ggd_invasion', via: 'picked' })]);
  });

  it('tell a switch to the suggestion', async () => {
    await ask();
    sent();
    await press('Convert as GGD Modern & Massive');
    await events(2);
    expect(sent()).toEqual([['source-answered', { answer: 'switched' }], converted({ from: 'ggd_mm', via: 'suggested' })]);
  });

  it('name the target when it knows the notes, and tell a wish for another source', async () => {
    fitsTheTargetAndAsks();
    await startApp();
    await pickEngines();
    await addMidi('groove.mid');
    await screen.findByText(/ notes in your file\.$/);
    sent();
    await userEvent.click(convertButton());
    await userEvent.click(await screen.findByRole('button', { name: 'Pick another source' }));
    expect(sent()).toEqual([
      ['source-asked', { missed: 'under50', engine: 'ezdrummer', via: 'picked' }],
      ['source-answered', { answer: 'picked' }],
    ]);
  });
});
