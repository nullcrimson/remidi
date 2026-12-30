import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { WasmCallError } from '../src/engine/errors';
import * as stub from './stubs/wasm';
import { MY_KIT, openEditor, openSettings, pickEngines, startApp, storePresets } from './eventSteps';
import { entry } from '../src/browser/entry';
import { fakeUmami, sentBy } from './umami';

const press = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));
const chips = () => screen.getAllByRole('button', { expanded: false, name: /^[A-G]/ });

const UNTOUCHED = { targets: 0, sources: 0, keyboard: 0, list: 0, filtered: false, resets: 0 };
const opened = (from: string, show = 'all') => ['editor-opened', { show, from }];
const closed = (how: string, counts: object = {}) => ['editor-closed', { how, ...UNTOUCHED, ...counts }];

describe('the events of the note editor', () => {
  const umami = fakeUmami();
  const sent = sentBy(umami);

  /** Closing gives back the history entry of the editor, a moment later. */
  const entryGivenBack = () => waitFor(() => expect(entry().noteEditor).toBeUndefined());

  async function openOnKick() {
    await startApp();
    await pickEngines();
    sent();
    await openEditor();
    expect(sent()).toEqual([opened('summary')]);
  }

  it('tell the button that closed it, and nothing for a page left after that', async () => {
    await openOnKick();
    await press('Done');
    expect(sent()).toEqual([closed('done')]);
    window.dispatchEvent(new Event('pagehide'));
    expect(sent()).toEqual([]);
    await entryGivenBack();
    await openEditor();
    await press('← Back');
    expect(sent()).toEqual([opened('summary'), closed('back')]);
  });

  it('tell the steps of the browser out of it and back in, and that the page was left with it open', async () => {
    await openOnKick();
    history.back();
    await waitFor(() => expect(umami).toHaveBeenCalled());
    expect(sent()).toEqual([closed('history')]);
    await screen.findByText(/Edit individual notes/);
    // Forward by hand: jsdom drops the entries ahead when the session replaces the current one, which no browser does.
    history.pushState({ ...entry(), noteEditor: true }, '');
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(sent()).toEqual([opened('history')]);
    window.dispatchEvent(new Event('pagehide'));
    expect(sent()).toEqual([closed('left')]);
  });

  it('count what was done in it, from nothing each time it opens', async () => {
    await openOnKick();
    await userEvent.click(chips()[1]);
    await press(/^Crash 1 ?C#3$/);
    await userEvent.click(chips()[2]);
    await press('E1');
    await press('Reset Kick');
    await userEvent.type(screen.getByRole('textbox', { name: 'Filter drums' }), 'sna');
    expect(sent()).toEqual([]);
    await press('Done');
    expect(sent()).toEqual([closed('done', { sources: 2, list: 1, filtered: true, resets: 1, sourceDrums: expect.any(String) })]);
    await openEditor();
    await userEvent.click(screen.getByRole('radio', { name: /^Issues/ }));
    await press('Done');
    expect(sent()).toEqual([opened('summary'), closed('done', { filtered: true })]);
    await openEditor();
    await press('Reset all');
    expect(sent()).toEqual([opened('summary'), ['editor-reset']]);
  });

  it('count a pick of a source note as neither a keyboard nor a list pick', async () => {
    await openOnKick();
    await userEvent.click(chips()[2]);
    await press('E1');
    await press('Done');
    expect(sent()).toEqual([['editor-closed', expect.objectContaining({ keyboard: 0, list: 0 })]]);
  });

  it('count no edit for a preset opened from its pencil and closed at once', async () => {
    storePresets(MY_KIT);
    await startApp();
    await press('Edit notes for My kit');
    expect(sent()).toEqual([opened('preset')]);
    await press('Done');
    expect(sent()).toEqual([closed('done')]);
  });

  it('tell that the missing drums opened it', async () => {
    await startApp();
    await pickEngines();
    await openSettings();
    sent();
    await userEvent.hover(screen.getByRole('button', { name: '1 drum played on another drum' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Change in note editor →' }));
    expect(sent()).toEqual([opened('missing', 'issues')]);
  });

  it('tell why its rows could not load', async () => {
    vi.mocked(stub.plan).mockImplementation(() => {
      throw new WasmCallError({ kind: 'badOverrides', detail: 'x' });
    });
    await startApp();
    await pickEngines();
    expect(sent().filter(([name]) => name !== 'engine-picked')).toEqual([['plan-failed', { kind: 'badOverrides' }]]);
  });
});
