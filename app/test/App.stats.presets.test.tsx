import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import * as stub from './stubs/wasm';
import { presetName } from './typed';
import { WasmCallError } from '../src/engine/errors';
import { failWrites, MY_KIT, openEditor, pickEngines, startApp, storePresets } from './eventSteps';
import { recordDownloads } from './downloads';
import { fakeUmami, sentBy } from './umami';

recordDownloads();

const press = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));

const choose = async (item: string) => {
  await press('More actions for My kit');
  await userEvent.click(screen.getByRole('menuitem', { name: item }));
};

describe('the events of presets', () => {
  const umami = fakeUmami();
  const sent = sentBy(umami);

  it('tell what was done with one', async () => {
    storePresets(MY_KIT);
    await startApp();
    await press(/^My kit/);
    expect(sent()).toEqual([['preset-loaded']]);
    await choose('Ableton rack');
    expect(sent()).toEqual([['rack-downloaded', { where: 'preset', edited: true }]]);
    await choose('Export');
    expect(sent()).toEqual([['preset-managed', { action: 'export' }]]);
    await choose('Duplicate');
    expect(sent()).toEqual([['preset-managed', { action: 'duplicate' }]]);
    await choose('Delete');
    expect(sent()).toEqual([['preset-managed', { action: 'delete' }]]);
  });

  it('tell that one is being renamed', async () => {
    storePresets(MY_KIT);
    await startApp();
    await choose('Rename');
    expect(sent()).toEqual([['preset-managed', { action: 'rename' }]]);
  });

  it('tell once that the browser stores no change', async () => {
    storePresets(MY_KIT);
    await startApp();
    const set = failWrites();
    await choose('Duplicate');
    await choose('Duplicate');
    set.mockRestore();
    expect(sent().filter(([name]) => name !== 'preset-managed')).toEqual([['presets-unsaved']]);
  });

  it('count the edits skipped and the files refused of an import', async () => {
    await startApp();
    vi.mocked(stub.parse_preset_file).mockImplementation((json) => {
      if (json === 'bad') throw new WasmCallError({ kind: 'badPreset', detail: 'no' });
      return { name: presetName('Kit'), src: 'ggd_invasion', tgt: 'ezdrummer', edits: {}, srcEdits: {}, skipped: ['a', 'b'] };
    });
    await userEvent.upload(
      screen.getAllByTestId('file-input')[0],
      [new File(['{}'], 'one.json'), new File(['bad'], 'two.json')],
      { applyAccept: false },
    );
    await waitFor(() => expect(umami).toHaveBeenCalled());
    expect(sent()).toEqual([['preset-imported', { files: 2, skipped: 2, failed: 1 }]]);
  });

  it('tell an updated one with its edits', async () => {
    storePresets(MY_KIT);
    await startApp();
    await press('Edit notes for My kit');
    sent();
    await press('Update preset');
    await press('Update');
    await waitFor(() => expect(umami).toHaveBeenCalled());
    expect(sent()).toEqual([['preset-saved', { how: 'update', stored: true, edits: 1 }]]);
  });

  it.each([true, false])('tell a new one, and whether the browser stored it: %s', async (stored) => {
    await startApp();
    await pickEngines();
    await openEditor();
    sent();
    const set = stored ? null : failWrites();
    await press('Save as preset');
    await press('Save');
    await waitFor(() => expect(umami).toHaveBeenCalled());
    set?.mockRestore();
    expect(sent().filter(([name]) => name !== 'presets-unsaved')).toEqual([['preset-saved', { how: 'new', stored, edits: 0 }]]);
  });
});
