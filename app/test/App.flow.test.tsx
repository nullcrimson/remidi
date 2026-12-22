import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../src/App';
import { RUNTIME } from './runtime';
import type { Conversion, CanonEntry, VoicePlan } from '../src/engine/midiremap';
import * as stub from './stubs/wasm';
import { typed } from './typed';
import { pickFrom, pickTo } from './eventSteps';

async function start() {
  render(<App runtime={RUNTIME} />);
  await waitFor(() => expect(screen.getByText('FROM')).toBeInTheDocument());
}

async function pickEngines() {
  await pickFrom('GGD Invasion');
  await pickTo('EZdrummer');
}

async function upload(...names: string[]) {
  const files = names.map((n) => new File([new Uint8Array([1])], n));
  await userEvent.upload(screen.getAllByTestId('file-input')[0], files);
}

async function convertAndOpenReport() {
  await start();
  await pickEngines();
  await upload('groove.mid');
  await userEvent.click(screen.getByRole('button', { name: /^Convert( \d+ files? to .+)?$/ }));
  await userEvent.click(await screen.findByRole('button', { name: /View report/i }));
  return screen.findByRole('dialog', { name: 'Conversion report' });
}

describe('App convert flow', () => {
  beforeEach(() => {
    vi.mocked(stub.engine_drums).mockReturnValue([]);
    vi.mocked(stub.engine_notes).mockReturnValue([]);
    vi.mocked(stub.canon_catalog).mockReturnValue(typed<CanonEntry[]>([
      { canon: 'china.1.hit', label: 'China 1', family: 'Cymbals' },
      { canon: 'kick.main', label: 'Kick', family: 'Kick' },
    ]));
    vi.mocked(stub.plan).mockReturnValue(typed<VoicePlan[]>([
      { canon: 'kick.main', label: 'Kick', family: 'Kick', srcNotes: [24], defaultTgtNote: 36, outcome: { status: 'direct', note: 36 } },
      { canon: 'china.1.hit', label: 'China 1', family: 'Cymbals', srcNotes: [60], defaultTgtNote: null, outcome: { status: 'dropped', otherDrum: false } },
    ]));
    vi.mocked(stub.remap).mockReturnValue(typed<Conversion>({ kind: 'done', picked: [], offers: [],
      bytes: new Uint8Array([1]),
      damage: [],
      report: {
        unmappedSource: { 51: { hits: 3, fate: 'removed' } },
        fallbackUsed: {},
        dropped: { 'china.1.hit': 2 },
        untouched: 5,
        converted: 10,
        merged: 0,
        read: 15,
        lost: 5,
      },
    }));
  });

  it('shows the edit summary only once both engines are chosen', async () => {
    await start();
    expect(screen.queryByText(/drums have a/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Edit individual notes/ })).not.toBeInTheDocument();
    await pickEngines();
    expect(screen.getByText(/drums have a/)).toBeInTheDocument();
  });

  it('spaces the tagline dash', async () => {
    await start();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('— drum MIDI converter');
  });

  it('takes unchanged notes to the drum channel setting', async () => {
    const dialog = await convertAndOpenReport();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Drum channel →' }));
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Drum channel' })).toHaveFocus(),
    );
    expect(screen.queryByRole('dialog', { name: 'Conversion report' })).not.toBeInTheDocument();
  });
});
