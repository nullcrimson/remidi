import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WasmCallError } from '../src/engine/errors';
import * as stub from './stubs/wasm';
import type { Conversion, Converted, VoicePlan } from '../src/engine/midiremap';
import { addMidi, convert, convertButton, MY_KIT, pickEngines, startApp, store, storePresets } from './eventSteps';
import { advises, SOURCE_ENGINES } from './sourceAdviceSteps';
import { recordDownloads } from './downloads';
import { typed, type Loose } from './typed';
import { fakeUmami, sentBy } from './umami';

const downloads = recordDownloads();

const press = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));

/** Clicks a link without following it: jsdom would leave the page, and take its address along. */
async function follow(link: HTMLElement) {
  document.addEventListener('click', (e) => e.preventDefault(), { once: true, capture: true });
  await userEvent.click(link);
}

const link = (name: string | RegExp) => screen.getByRole('link', { name });

function reports(report: Partial<Loose<Converted['report']>>) {
  vi.mocked(stub.remap).mockReturnValue(typed<Conversion>({
    kind: 'done',
    picked: [],
    offers: [],
    bytes: new Uint8Array([1]),
    damage: [],
    report: { unmappedSource: {}, fallbackUsed: {}, dropped: {}, untouched: 0, converted: 10, merged: 0, read: 10, lost: 0, ...report },
  }));
}

const ONE_UNRECOGNIZED = { unmappedSource: { 51: { hits: 2, fate: 'removed' as const } } };
const SESSION = { version: 1, src: 'ggd_invasion', tgt: 'ezdrummer', edits: {}, srcEdits: {} };

const converted = (what: object) => ['converted', expect.objectContaining(what)];
const CONVERTED = converted({ from: 'ggd_invasion', to: 'ezdrummer' });

const umami = fakeUmami();
const sent = sentBy(umami);

async function ready(...files: string[]) {
  await startApp();
  await pickEngines();
  await addMidi(...files);
  sent();
}

describe('the events of converting', () => {
  it('tell the pair and what was lost, the download and the next round', async () => {
    reports({
      unmappedSource: { 51: { hits: 1, fate: 'removed' }, 52: { hits: 1, fate: 'removed' } },
      fallbackUsed: { 'hat.open3': { standIn: 'hat.open1', note: 46, count: 2 } },
      dropped: { 'china.1.hit': 1, 'hat.cc': 1, 'crash.1.hit': 1 },
      converted: 4,
      read: 9,
      lost: 5,
    });
    await ready('groove.mid');
    await convert();
    expect(sent()).toEqual([['converted', {
      from: 'ggd_invasion',
      to: 'ezdrummer',
      pair: 'ggd_invasion>ezdrummer',
      files: 1,
      failed: 0,
      damaged: 0,
      channel: 'auto',
      offered: 0,
      missing: 'nearest',
      edited: false,
      preset: false,
      dropped: 3,
      approximated: 1,
      unrecognized: 2,
      unrecognizedNotes: '51,52',
      droppedDrums: 'china.1.hit,crash.1.hit,hat.cc',
      approximatedDrums: 'hat.open3>hat.open1',
      closer: '',
      missed: 'under25',
      lost: 'over50',
      via: 'picked',
      closest: '',
    }]]);
    await follow(link(/Download \.mid/));
    expect(sent()).toEqual([['downloaded', { files: 1, how: 'single' }]]);
    await press('Convert more');
    expect(sent()).toEqual([['convert-again']]);
  });

  it('tell how a batch was downloaded, and not one the browser took no zip of', async () => {
    await ready('a.mid', 'b.mid');
    await convert();
    expect(sent()).toEqual([converted({ files: 2, failed: 0 })]);
    await follow(screen.getAllByRole('link', { name: '↓ .mid' })[0]);
    expect(sent()).toEqual([['downloaded', { files: 1, how: 'file' }]]);
    const url = vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
      throw new Error('no room');
    });
    const quiet = (e: ErrorEvent) => e.preventDefault();
    window.addEventListener('error', quiet);
    await press(/Download 2 files/);
    window.removeEventListener('error', quiet);
    url.mockRestore();
    expect(sent()).toEqual([]);
    await press(/Download 2 files/);
    expect(downloads()).toHaveLength(1);
    expect(sent()).toEqual([['downloaded', { files: 2, how: 'zip' }]]);
  });

  it('tell each kind of failure once, with its files', async () => {
    const bad = () => {
      throw new WasmCallError({ kind: 'badMidi', detail: 'x' });
    };
    vi.mocked(stub.remap).mockImplementationOnce(bad).mockImplementationOnce(bad).mockImplementationOnce(() => {
      throw new Error('boom');
    });
    await ready('a.mid', 'b.mid', 'c.mid');
    await userEvent.click(convertButton());
    await screen.findByRole('alert');
    expect(sent()).toEqual([
      ['file-failed', { kind: 'badMidi', files: 2 }],
      ['file-failed', { kind: 'internal', files: 1 }],
      converted({ files: 0, failed: 3 }),
    ]);
  });

  describe('tell how the source came to be', () => {
    afterEach(() => window.history.replaceState(null, '', '/'));

    it.each([
      ['restored', '/', SESSION],
      ['link', '/?from=ggd_invasion&to=ezdrummer', null],
      ['link', '/?from=ggd_invasion&to=ezdrummer', SESSION],
      ['restored', '/?to=ezdrummer', SESSION],
    ])('%s for %s', async (via, address, session) => {
      if (session !== null) store('session', session);
      window.history.replaceState(null, '', address);
      await startApp();
      await addMidi('groove.mid');
      sent();
      await convert();
      expect(sent()).toEqual([converted({ via })]);
    });
  });

  it('tell a conversion with a preset and its edits, and a rack of them', async () => {
    storePresets(MY_KIT);
    await startApp();
    await press(/^My kit/);
    await addMidi('groove.mid');
    sent();
    await convert();
    expect(sent()).toEqual([converted({ preset: true, edited: true })]);
    await press(/^Download an Ableton rack for /);
    expect(sent()).toEqual([['rack-downloaded', { where: 'summary', edited: true }]]);
  });

  it('tell a rack without edits', async () => {
    await ready();
    await press(/^Download an Ableton rack for /);
    expect(sent()).toEqual([['rack-downloaded', { where: 'summary', edited: false }]]);
  });

  describe('when another source fits better', () => {
    const adviseRock = () => {
      vi.mocked(stub.engine_catalog).mockReturnValue(SOURCE_ENGINES);
      advises(10, {
        ggd_invasion: { own: 5, engine: 'ggd_rock', recognized: 9 },
        ggd_rock: { own: 9, engine: 'ggd_mm', recognized: 10 },
      });
    };

    it('name the source offered and not taken', async () => {
      adviseRock();
      await ready('groove.mid');
      await screen.findByRole('button', { name: 'Use GGD Rock Fundamentals' });
      await convert();
      expect(sent()).toEqual([converted({ from: 'ggd_invasion', closer: 'ggd_rock' })]);
    });

    it('tell that it was taken', async () => {
      adviseRock();
      await ready('groove.mid');
      await userEvent.click(await screen.findByRole('button', { name: 'Use GGD Rock Fundamentals' }));
      expect(sent()).toEqual([['source-suggestion-used', { engine: 'ggd_rock', where: 'engines' }]]);
      await convert();
      expect(sent()).toEqual([converted({ from: 'ggd_rock', via: 'suggested' })]);
    });

    it('tell a search that failed from one that found none', async () => {
      await ready('groove.mid');
      vi.mocked(stub.source_advice).mockImplementation(() => {
        throw new Error('advice failed');
      });
      await convert();
      expect(sent()).toEqual([converted({ closer: 'advice-failed' })]);
    });
  });
});

describe('the events of the report', () => {
  async function openReport() {
    await ready('groove.mid');
    await convert();
    sent();
    await press(/View report/);
    expect(sent()).toEqual([['report-opened']]);
  }

  it.each([
    ['Pick a target →', { dropped: { 'china.1.hit': 2 } }, 'pick-target', [['editor-opened', { show: 'all', from: 'report' }]]],
    ['Assign →', ONE_UNRECOGNIZED, 'assign', [['editor-opened', { show: 'all', from: 'report' }]]],
    ['Drum channel →', { untouched: 4 }, 'channel-hint', []],
  ])('tell the fix taken: %s', async (button, report, fix, then) => {
    reports(report);
    await openReport();
    await press(button);
    expect(sent()).toEqual([['report-fix-used', { fix }], ...then]);
  });

  it('tell the ways to reach the author', async () => {
    await openReport();
    await follow(link('GitHub issue'));
    await follow(link('null.crimson.dev@gmail.com'));
    expect(sent()).toEqual([['contact-used', { link: 'issues' }], ['contact-used', { link: 'email' }]]);
  });

  describe('on dropping the missing drums', () => {
    const swappedChina = () => {
      vi.mocked(stub.plan).mockReturnValue(typed<VoicePlan[]>([
        { canon: 'china.1.hit', label: 'China 1', family: 'Cymbals', srcNotes: [60], defaultTgtNote: 49, outcome: { status: 'fallback', standIn: 'crash.1.hit', note: 49, otherDrum: true } },
      ]));
      reports({ fallbackUsed: { 'china.1.hit': { standIn: 'crash.1.hit', note: 49, count: 3 } } });
    };

    it('name the report', async () => {
      swappedChina();
      await openReport();
      await userEvent.click(screen.getAllByRole('button', { name: 'Drop missing drums & convert again' }).at(-1)!);
      await vi.waitFor(() => expect(umami).toHaveBeenCalledTimes(2));
      expect(sent()).toEqual([['missing-dropped', { where: 'report' }], converted({ missing: 'drop' })]);
    });

    it('name the done card', async () => {
      swappedChina();
      await ready('groove.mid');
      await convert();
      sent();
      await press('Drop missing drums & convert again');
      await vi.waitFor(() => expect(umami).toHaveBeenCalledTimes(2));
      expect(sent()).toEqual([['missing-dropped', { where: 'done' }], converted({ missing: 'drop' })]);
    });
  });
});

describe('the events of the done card', () => {
  it('tell a wish for another source', async () => {
    reports(ONE_UNRECOGNIZED);
    await ready('groove.mid');
    await convert();
    expect(sent()).toEqual([CONVERTED]);
    await press('Pick another source');
    expect(sent()).toEqual([['done-wrong-source']]);
  });

  it('tell a wish to assign the notes', async () => {
    reports(ONE_UNRECOGNIZED);
    await ready('groove.mid');
    await convert();
    sent();
    await press('Assign the notes');
    expect(sent()).toEqual([['done-assign-unrecognized'], ['editor-opened', { show: 'all', from: 'done' }]]);
  });

  it('tell a mapping reported, and hand the form what the conversion read, lost and was set to', async () => {
    await ready('groove.mid');
    await convert();
    sent();
    const report = link('Wrong mapping? Report it');
    await follow(report);
    expect(sent()).toEqual([['mapping-reported', { from: 'ggd_invasion', to: 'ezdrummer', missed: 'none', lost: 'under10', closer: '', edited: false, offered: false }]]);
    expect(Object.fromEntries(new URL(report.getAttribute('href')!).searchParams)).toEqual({
      from: 'ggd_invasion',
      to: 'ezdrummer',
      lang: 'en',
      build: '',
      files: '1',
      read: '41',
      lost: '1',
      unrecognized: '',
      dropped: 'china.1.hit',
      approximated: 'hat.open3>hat.open1',
      closer: '',
      missing: 'nearest',
      keep: 'remove',
      channel: 'auto',
      edited: 'false',
      offered: 'false',
    });
  });
});
