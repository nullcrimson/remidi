import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { addMidi, openPicker, openSettings, pickEngines, pickFrom, startApp, store } from './eventSteps';
import { fakeUmami, sentBy } from './umami';

const midi = (name: string) => new File([new Uint8Array([1])], name);
const upload = (...files: File[]) => userEvent.upload(screen.getAllByTestId('file-input')[0], files);

/** A file whose bytes and text the browser cannot read. */
function unreadable(name: string): File {
  const lost = () => Promise.reject(new DOMException('gone', 'NotReadableError'));
  return Object.defineProperties(midi(name), { text: { value: lost }, arrayBuffer: { value: lost } });
}

/** The first work for the converter meets that jsdom has no Worker. */
const NO_WORKER = ['trouble-met', { what: 'worker-unavailable' }];

describe('the events of setting up a conversion', () => {
  const umami = fakeUmami();
  const sent = sentBy(umami);

  it('tell how each engine was picked and swapped', async () => {
    await startApp();
    expect(sent()).toEqual([]);
    await pickFrom('GGD Invasion');
    expect(sent()).toEqual([['engine-picked', { side: 'from', id: 'ggd_invasion', via: 'list' }]]);
    const to = await openPicker('TO');
    await userEvent.type(within(to).getByRole('combobox', { name: 'Filter TO engines' }), 'ez{Enter}');
    expect(sent()).toEqual([['engine-picked', { side: 'to', id: 'ezdrummer', via: 'filter' }]]);
    await userEvent.click(screen.getByRole('button', { name: 'Swap FROM and TO' }));
    expect(sent()).toEqual([['engines-swapped', { where: 'button' }]]);
  });

  it('tell a star set and cleared, and an engine picked by its star', async () => {
    await startApp();
    const to = await openPicker('TO');
    const star = () => userEvent.click(within(to).getByTestId('star-ezdrummer'));
    await star();
    await star();
    expect(sent()).toEqual([
      ['engine-starred', { id: 'ezdrummer', on: true }],
      ['engine-starred', { id: 'ezdrummer', on: false }],
    ]);
    await star();
    sent();
    await userEvent.click(within(to).getByRole('option', { name: 'EZdrummer' }));
    expect(sent()).toEqual([['engine-picked', { side: 'to', id: 'ezdrummer', via: 'favorite' }]]);
  });

  it('tell an engine picked by the chip of its star', async () => {
    store('favorites:to', ['ezdrummer']);
    await startApp();
    await userEvent.click(within(screen.getByRole('group', { name: 'TO engine' })).getByRole('button', { name: 'EZdrummer' }));
    expect(sent()).toEqual([['engine-picked', { side: 'to', id: 'ezdrummer', via: 'favorite' }]]);
  });

  it('tell each setting that changed', async () => {
    await startApp();
    await openSettings();
    await userEvent.click(screen.getByRole('radio', { name: 'C-2' }));
    expect(sent()).toEqual([['setting-changed', { setting: 'octave', value: 'c2' }]]);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Drum channel' }), '10');
    expect(sent()).toEqual([['setting-changed', { setting: 'channel', value: 'one' }]]);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Drum channel' }), 'all');
    expect(sent()).toEqual([['setting-changed', { setting: 'channel', value: 'all' }]]);
    await userEvent.click(screen.getByText('Drop'));
    expect(sent()).toEqual([['setting-changed', { setting: 'missing', value: 'drop' }]]);
    await userEvent.click(screen.getByRole('radio', { name: 'Keep as they are' }));
    expect(sent()).toEqual([['setting-changed', { setting: 'unrecognized', value: 'keep' }]]);
  });

  it('tell how files came and went', async () => {
    await startApp();
    await addMidi('a.mid', 'b.mid');
    expect(sent()).toEqual([['midi-added', { files: 2, via: 'picker', unreadable: 0 }]]);
    await userEvent.click(screen.getByRole('button', { name: 'Remove a.mid' }));
    expect(sent()).toEqual([['file-removed', { all: false }]]);
    fireEvent.drop(window, { dataTransfer: { files: [midi('groove.mid')] } });
    await waitFor(() => expect(umami).toHaveBeenCalled());
    expect(sent()).toEqual([['midi-added', { files: 1, via: 'drop', unreadable: 0 }]]);
    await upload(unreadable('gone.mid'), midi('fill.mid'));
    expect(sent()).toEqual([
      ['files-refused', { kind: 'unreadable', files: 'one' }],
      ['midi-added', { files: 1, via: 'picker', unreadable: 1 }],
    ]);
    await userEvent.click(screen.getByRole('button', { name: 'clear all' }));
    expect(sent()).toEqual([['file-removed', { all: true }]]);
  });

  it('count a preset file the browser could not read as a preset, not as a MIDI file', async () => {
    await startApp();
    await upload(midi('groove.mid'), unreadable('lost.json'));
    expect(sent()).toEqual([
      ['files-refused', { kind: 'unreadable', files: 'one' }],
      ['midi-added', { files: 1, via: 'picker', unreadable: 0 }],
    ]);
  });

  it('tell a sample added before both engines are chosen', async () => {
    await startApp();
    await pickFrom('GGD Invasion');
    sent();
    await userEvent.click(screen.getByRole('button', { name: 'Try it with a sample groove' }));
    expect(sent()).toEqual([
      ['sample-used', { converted: false }],
      ['midi-added', { files: 1, via: 'sample', unreadable: 0 }],
      NO_WORKER,
    ]);
  });

  it('tell a sample that converts at once', async () => {
    await startApp();
    await pickEngines();
    sent();
    await userEvent.click(screen.getByRole('button', { name: 'Try it with a sample groove' }));
    await screen.findByRole('button', { name: /View report/i });
    expect(sent()).toEqual([
      ['sample-used', { converted: true }],
      ['midi-added', { files: 1, via: 'sample', unreadable: 0 }],
      ['converted', expect.objectContaining({ from: 'ggd_invasion', to: 'ezdrummer', files: 1 })],
    ]);
  });
});
