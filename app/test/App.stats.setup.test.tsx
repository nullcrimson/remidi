import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Engine } from '../src/engine/midiremap';
import * as stub from './stubs/wasm';
import { addMidi, convert, openPicker, openSettings, pickEngines, pickFrom, pickTo, startApp } from './eventSteps';
import { advises } from './sourceAdviceSteps';
import { typed } from './typed';
import { fakeUmami } from './umami';

describe('the events of setting up a conversion', () => {
  const umami = fakeUmami();

  it('sends engine-picked from the FROM list', async () => {
    await startApp();
    await pickFrom('GGD Invasion');
    expect(umami).toHaveBeenCalledWith('engine-picked', { side: 'from', id: 'ggd_invasion', via: 'list' });
  });

  it('sends engine-picked from the TO list', async () => {
    await startApp();
    await pickTo('EZdrummer');
    expect(umami).toHaveBeenCalledWith('engine-picked', { side: 'to', id: 'ezdrummer', via: 'list' });
  });

  it('sends engine-picked with via filter for an engine picked after typing in the filter', async () => {
    await startApp();
    const picker = await openPicker('TO');
    await userEvent.type(within(picker).getByRole('combobox', { name: 'Filter TO engines' }), 'ez{Enter}');
    expect(umami).toHaveBeenCalledWith('engine-picked', { side: 'to', id: 'ezdrummer', via: 'filter' });
  });

  it('sends engine-picked with via favorite for a starred engine', async () => {
    await startApp();
    const picker = await openPicker('TO');
    await userEvent.click(within(picker).getByTestId('star-ezdrummer'));
    await userEvent.click(within(picker).getByRole('option', { name: 'EZdrummer' }));
    expect(umami).toHaveBeenCalledWith('engine-picked', { side: 'to', id: 'ezdrummer', via: 'favorite' });
  });

  it('sends engines-swapped when swap is pressed', async () => {
    await startApp();
    await pickEngines();
    await userEvent.click(screen.getByRole('button', { name: 'Swap FROM and TO' }));
    expect(umami).toHaveBeenCalledWith('engines-swapped', { where: 'button' });
  });

  it('sends engine-starred with on true when a star is set', async () => {
    await startApp();
    await openPicker('FROM');
    await userEvent.click(screen.getByTestId('star-ezdrummer'));
    expect(umami).toHaveBeenCalledWith('engine-starred', { id: 'ezdrummer', on: true });
  });

  it('sends engine-starred with on false when a star is cleared', async () => {
    await startApp();
    await openPicker('FROM');
    await userEvent.click(screen.getByTestId('star-ezdrummer'));
    await userEvent.click(screen.getByTestId('star-ezdrummer'));
    expect(umami).toHaveBeenLastCalledWith('engine-starred', { id: 'ezdrummer', on: false });
  });

  it('sends file-removed with all false for one file', async () => {
    await startApp();
    await addMidi('a.mid', 'b.mid');
    await userEvent.click(screen.getByRole('button', { name: 'Remove a.mid' }));
    expect(umami).toHaveBeenCalledWith('file-removed', { all: false });
  });

  it('sends file-removed with all true when the list is cleared', async () => {
    await startApp();
    await addMidi('a.mid', 'b.mid');
    await userEvent.click(screen.getByRole('button', { name: 'clear all' }));
    expect(umami).toHaveBeenCalledWith('file-removed', { all: true });
  });

  it('sends setting-changed for the octave convention', async () => {
    await startApp();
    await openSettings();
    await userEvent.click(screen.getByRole('radio', { name: 'C-2' }));
    expect(umami).toHaveBeenCalledWith('setting-changed', { setting: 'octave', value: 'c2' });
  });

  it('sends setting-changed with value one for a single drum channel', async () => {
    await startApp();
    await openSettings();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Drum channel' }), '10');
    expect(umami).toHaveBeenCalledWith('setting-changed', { setting: 'channel', value: 'one' });
  });

  it('sends setting-changed with value all for every channel', async () => {
    await startApp();
    await openSettings();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Drum channel' }), 'all');
    expect(umami).toHaveBeenCalledWith('setting-changed', { setting: 'channel', value: 'all' });
  });

  it('sends setting-changed for the missing-drums setting', async () => {
    await startApp();
    await userEvent.click(screen.getByText('Drop'));
    expect(umami).toHaveBeenCalledWith('setting-changed', { setting: 'missing', value: 'drop' });
  });

  it('sends setting-changed for the unrecognized-notes setting', async () => {
    await startApp();
    await openSettings();
    await userEvent.click(screen.getByRole('radio', { name: 'Keep as they are' }));
    expect(umami).toHaveBeenCalledWith('setting-changed', { setting: 'unrecognized', value: 'keep' });
  });

  it('sends midi-added with via picker for files chosen in the file dialog', async () => {
    await startApp();
    await addMidi('groove.mid');
    expect(umami).toHaveBeenCalledWith('midi-added', { files: 1, via: 'picker', unreadable: 0 });
  });

  it('sends midi-added with via drop for files dropped on the page', async () => {
    await startApp();
    fireEvent.drop(window, { dataTransfer: { files: [new File([new Uint8Array([1])], 'groove.mid')] } });
    await waitFor(() => expect(umami).toHaveBeenCalledWith('midi-added', { files: 1, via: 'drop', unreadable: 0 }));
  });

  it('sends midi-added with no unreadable file for a preset file the browser could not read', async () => {
    await startApp();
    const lost = new File(['{}'], 'lost.json');
    Object.defineProperty(lost, 'text', { value: () => Promise.reject(new DOMException('gone', 'NotReadableError')) });
    await userEvent.upload(screen.getAllByTestId('file-input')[0], [new File([new Uint8Array([1])], 'groove.mid'), lost]);
    expect(umami).toHaveBeenCalledWith('midi-added', { files: 1, via: 'picker', unreadable: 0 });
  });

  it('sends midi-added with the number of MIDI files the browser could not read', async () => {
    await startApp();
    const unreadable = new File([new Uint8Array([1])], 'gone.mid');
    Object.defineProperty(unreadable, 'arrayBuffer', { value: () => Promise.reject(new DOMException('gone', 'NotReadableError')) });
    await addMidi('groove.mid');
    umami.mockClear();
    await userEvent.upload(screen.getAllByTestId('file-input')[0], [unreadable, new File([new Uint8Array([1])], 'fill.mid')]);
    expect(umami).toHaveBeenCalledWith('midi-added', { files: 1, via: 'picker', unreadable: 1 });
  });

  it('sends sample-used and midi-added via sample for a sample added with only FROM chosen', async () => {
    await startApp();
    await pickFrom('GGD Invasion');
    await userEvent.click(screen.getByRole('button', { name: 'Try it with a sample groove' }));
    expect(umami).toHaveBeenCalledWith('sample-used', { converted: false });
    expect(umami).toHaveBeenCalledWith('midi-added', { files: 1, via: 'sample', unreadable: 0 });
  });

  it('sends sample-used with converted true and the conversion for a sample added with both engines chosen', async () => {
    await startApp();
    await pickEngines();
    await userEvent.click(screen.getByRole('button', { name: 'Try it with a sample groove' }));
    await screen.findByRole('button', { name: /View report/i });
    expect(umami).toHaveBeenCalledWith('sample-used', { converted: true });
    expect(umami).toHaveBeenCalledWith('converted', expect.objectContaining({ from: 'ggd_invasion', to: 'ezdrummer', files: 1 }));
  });

  const ROCK_SUGGESTION = 'Use GGD Rock Fundamentals';

  async function offerAdvice(): Promise<void> {
    vi.mocked(stub.engine_catalog).mockReturnValue(typed<Engine[]>([
      { id: 'ggd_invasion', name: 'GGD Invasion', fullName: 'GetGood Drums Invasion' },
      { id: 'ezdrummer', name: 'EZdrummer', fullName: 'Toontrack EZdrummer 3' },
      { id: 'ggd_mm', name: 'GGD Modern & Massive', fullName: 'GetGood Drums Modern & Massive' },
      { id: 'ggd_rock', name: 'GGD Rock Fundamentals', fullName: 'GetGood Drums Rock Fundamentals' },
    ]));
    advises(10, {
      ggd_invasion: { own: 5, engine: 'ggd_rock', recognized: 9 },
      ggd_rock: { own: 9, engine: 'ggd_mm', recognized: 10 },
    });
    await startApp();
    await pickEngines();
    await addMidi('groove.mid');
  }

  it('sends source-suggestion-used with the place and the engine of the suggestion chosen', async () => {
    await offerAdvice();
    await userEvent.click(await screen.findByRole('button', { name: ROCK_SUGGESTION }));
    expect(umami).toHaveBeenCalledWith('source-suggestion-used', { engine: 'ggd_rock', where: 'engines' });
  });

  it('sends converted with via suggested after a suggestion is taken as the source', async () => {
    await offerAdvice();
    await userEvent.click(await screen.findByRole('button', { name: ROCK_SUGGESTION }));
    await convert();
    expect(umami).toHaveBeenCalledWith('converted', expect.objectContaining({ from: 'ggd_rock', via: 'suggested' }));
  });

  it('sends converted with the best source the notice offered', async () => {
    await offerAdvice();
    await screen.findByRole('button', { name: ROCK_SUGGESTION });
    await convert();
    expect(umami).toHaveBeenCalledWith('converted', expect.objectContaining({ closer: 'ggd_rock' }));
  });

  it('sends converted with a failed advice told apart from no suggestion', async () => {
    await startApp();
    await pickEngines();
    await addMidi('groove.mid');
    vi.mocked(stub.source_advice).mockImplementation(() => {
      throw new Error('advice failed');
    });
    await convert();
    expect(umami).toHaveBeenCalledWith('converted', expect.objectContaining({ closer: 'advice-failed' }));
  });
});
