import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import type { BatchResult } from '../../src/convert/run/batch';
import type { Converter } from '../../src/convert/run/converter';
import type { Runtime } from '../../src/convert/run/runtime';
import { entry, forgetEntry, keepInEntry } from '../../src/browser/entry';
import { readStored } from '../../src/browser/storage';
import { loadSession, saveSession as save, useSessionKept, type Session } from '../../src/convert/selection/session';
import { useRemapper, type Remapper } from '../../src/convert/useRemapper';
import { WasmCallError } from '../../src/engine/errors';
import type { Note, PartSummary, Report } from '../../src/engine/midiremap';
import { shownTgtPick } from '../picks';
import { RUNTIME } from '../runtime';
import * as stub from '../stubs/wasm';
import { advisedOf, canon, engineId, note, typed } from '../typed';
import { fakeUmami } from '../umami';
import { actionsOf } from './actions';

const KICK = canon('kick.main');
const OWN_NOTE = note(36);
const FILE = { name: 'groove.mid', bytes: new Uint8Array([9]) };
const REPORT = typed<Report>({ unmappedSource: {}, fallbackUsed: {}, dropped: {}, untouched: 0, converted: 1, merged: 0, read: 1, lost: 0 });
const DONE: BatchResult = { ok: [{ input: FILE, bytes: new Uint8Array([1]), report: REPORT, damage: [], picked: [], offers: [] }], failed: [], asked: [], heavy: false };

type Screen = { current: Remapper };

async function opened(runtime: Runtime = RUNTIME): Promise<Screen> {
  const { result } = renderHook(() => useRemapper(runtime));
  await waitFor(() => expect(result.current.catalog.status).toBe('ready'));
  return result;
}

async function chosen(runtime: Runtime = RUNTIME): Promise<Screen> {
  const screen = await opened(runtime);
  act(() => screen.current.chooseSrc(engineId('ggd_invasion')));
  act(() => screen.current.chooseTgt(engineId('ezdrummer')));
  return screen;
}

async function converted(): Promise<Screen> {
  const screen = await chosen();
  act(() => screen.current.addFiles([FILE]));
  await act(() => actionsOf(screen.current).convert());
  expect(shown(screen)).toBe('done');
  return screen;
}

beforeEach(() => {
  localStorage.clear();
  forgetEntry();
});

it('lists the engines by display name', async () => {
  const screen = await opened();
  expect(screen.current.engines.map((e) => e.name)).toEqual(['EZdrummer', 'GGD Invasion']);
});

const shown = (screen: Screen) => screen.current.conversion.conv.kind;

function playKickOn(screen: Screen, key: Note): void {
  act(() => screen.current.editor.openPick(KICK));
  act(() => screen.current.editor.chooseNote(shownTgtPick(screen.current.editor), key));
}

/** A run that ends when `finish` is called. */
function heldRun() {
  let end: (result: BatchResult) => void = () => {};
  const converter: Converter = {
    convert: () => new Promise((resolve) => {
      end = resolve;
    }),
    advice: async (_files, _channel, source, target) => advisedOf(source, target, { kind: 'fits' }),
  };
  let run: Promise<void> = Promise.resolve();
  return {
    runtime: () => ({ ...RUNTIME, converter }),
    start: (screen: Screen) => act(() => {
      run = actionsOf(screen.current).convert();
    }),
    finish: () => act(() => {
      end(DONE);
      return run;
    }),
  };
}

describe('what a change does to the result on show', () => {
  const umami = fakeUmami();

  it('a note edit takes it away, and undoing the edit brings it back without converting again', async () => {
    const screen = await converted();
    playKickOn(screen, note(50));
    expect(shown(screen)).toBe('idle');
    playKickOn(screen, OWN_NOTE);
    expect(shown(screen)).toBe('done');
    expect(stub.remap).toHaveBeenCalledOnce();
  });

  it.each<[string, (r: Remapper) => void, (r: Remapper) => void]>([
    ['Missing drums', (r) => r.setMissing('drop'), (r) => r.setMissing('nearest')],
    ['Unrecognized notes', (r) => r.setUnrecognized('keep'), (r) => r.setUnrecognized('remove')],
    ['the drum channel', (r) => r.setChannel('all'), (r) => r.setChannel('auto')],
  ])('%s changed takes it away, and set back leaves it gone', async (_setting, change, setBack) => {
    const screen = await converted();
    act(() => change(screen.current));
    expect(shown(screen)).toBe('idle');
    act(() => setBack(screen.current));
    expect(shown(screen)).toBe('idle');
  });

  it('choosing the engine already chosen takes it and the edits away', async () => {
    const screen = await chosen();
    act(() => screen.current.addFiles([FILE]));
    playKickOn(screen, note(50));
    await act(() => actionsOf(screen.current).convert());
    act(() => screen.current.chooseSrc(engineId('ggd_invasion')));
    expect([shown(screen), screen.current.editor.edits]).toEqual(['idle', {}]);
  });

  it('opening a preset under the same setup, or naming notes the other way, keeps it', async () => {
    const screen = await converted();
    act(() => screen.current.setPreset('p1'));
    act(() => screen.current.setOct('c2'));
    expect(shown(screen)).toBe('done');
  });

  it('adding only files that are no MIDI keeps it, and names them until the next add', async () => {
    const screen = await converted();
    act(() => screen.current.addFiles([], ['notes.txt']));
    expect([shown(screen), screen.current.skipped]).toEqual(['done', ['notes.txt']]);
    act(() => screen.current.addFiles([{ ...FILE, name: 'b.mid' }], []));
    expect(screen.current.skipped).toEqual([]);
  });

  it('a note edit while converting lets the run finish, and undoing the edit shows what it made', async () => {
    const held = heldRun();
    const screen = await chosen(held.runtime());
    act(() => screen.current.addFiles([FILE]));
    held.start(screen);
    playKickOn(screen, note(50));
    await held.finish();
    expect(shown(screen)).toBe('idle');
    expect(umami).toHaveBeenCalledWith('converted', expect.anything());
    playKickOn(screen, OWN_NOTE);
    expect(shown(screen)).toBe('done');
  });

  it('a run still going shows as running, and one that ends after the engines changed is not shown', async () => {
    const held = heldRun();
    const screen = await chosen(held.runtime());
    act(() => screen.current.addFiles([FILE]));
    held.start(screen);
    expect(shown(screen)).toBe('running');
    act(() => screen.current.swap());
    act(() => screen.current.swap());
    vi.mocked(URL.createObjectURL).mockClear();
    await held.finish();
    expect(shown(screen)).toBe('idle');
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });
});

describe('the session', () => {
  const STORED = typed<Session>({
    src: 'ggd_invasion',
    tgt: 'ezdrummer',
    oct: 'c2',
    channel: '10',
    missing: 'drop',
    unrecognized: 'keep',
    presetId: 'p1',
    edits: { 'kick.main': 35 },
    srcEdits: { 24: 'snare1.hit' },
  });

  const setAside = () =>
    (JSON.parse(readStored('quarantine') ?? '[]') as { raw: string }[]).map((entry) => JSON.parse(entry.raw) as unknown);

  /** Stored by an earlier page: the entry of the one that opens is empty. */
  const saveSession = (session: Session) => {
    save(session, { engines: [], vocabulary: new Map() });
    forgetEntry();
    localStorage.removeItem('midiremap:quarantine');
  };

  afterEach(() => window.history.replaceState(null, '', '/'));

  it('brings back the last setup and unsaved edits, and holds each change of them', async () => {
    saveSession(STORED);
    const screen = await opened();
    expect(screen.current).toMatchObject({ src: 'ggd_invasion', tgt: 'ezdrummer', oct: 'c2', channel: '10', missing: 'drop', unrecognized: 'keep', presetId: 'p1' });
    expect(screen.current.editor).toMatchObject({ edits: STORED.edits, srcEdits: STORED.srcEdits });
    act(() => screen.current.editor.clearSrcCanon(note(24)));
    act(() => screen.current.setUnrecognized('remove'));
    expect(loadSession()).toEqual({ ...STORED, unrecognized: 'remove', srcEdits: {} });
  });

  it('loses an engine this version no longer has, with the edits made for it', async () => {
    saveSession({ ...STORED, tgt: engineId('gone_engine') });
    const screen = await opened();
    expect(screen.current).toMatchObject({ src: 'ggd_invasion', tgt: null, presetId: null });
    expect(screen.current.editor.edits).toEqual({});
    expect(setAside()).toEqual([{ ...STORED, version: 1, tgt: 'gone_engine' }]);
  });

  it('sets nothing aside for a session it knows whole', async () => {
    saveSession(STORED);
    await opened();
    expect(setAside()).toEqual([]);
  });

  describe('after a link', () => {
    const left = () => keepInEntry(localStorage.getItem('midiremap:session')!);
    const asLeft = async (runtime = RUNTIME) => {
      const screen = await opened(runtime);
      expect(screen.current).toMatchObject({ src: 'ggd_invasion', tgt: 'ezdrummer', presetId: 'p1' });
      expect(screen.current.editor.edits).toEqual(STORED.edits);
    };

    beforeEach(() => {
      saveSession(STORED);
      window.history.replaceState(null, '', '/#from=ezdrummer');
    });

    it('comes back as the page was left when the browser brings it back', async () => {
      left();
      await asLeft();
    });

    it('comes back on the reload of the update notice of a build that kept nothing in the entry', async () => {
      await asLeft({ ...RUNTIME, updates: { ...RUNTIME.updates, applied: { from: null, result: 'landed' } } });
    });

    it('gives way to the link the visitor follows', async () => {
      const screen = await opened();
      expect(screen.current).toMatchObject({ src: 'ezdrummer', presetId: null });
      expect(screen.current.editor.edits).toEqual({});
    });

    it('gives way to the link still when the converter could not load the first time', async () => {
      const { result, unmount } = renderHook(() => useRemapper({ ...RUNTIME, load: () => Promise.reject(new Error('wasm boom')) }));
      await waitFor(() => expect(result.current.catalog.status).toBe('error'));
      unmount();
      const screen = await opened();
      expect(screen.current.src).toBe('ezdrummer');
    });
  });

  it('goes with the visitor to the entry Back lands on, but not to one a link in the page opened', async () => {
    saveSession(STORED);
    await opened();
    const latest = entry().session;
    window.history.replaceState({ session: 'older' }, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(entry().session).toBe(latest);
    window.history.replaceState(null, '', '/#from=ezdrummer');
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(entry().session).toBeUndefined();
  });

  it('tells whether a reload brings it back: while the entry takes it, whatever the storage does', async () => {
    const screen = await chosen();
    const { result: kept } = renderHook(useSessionKept);
    const storage = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    act(() => screen.current.setMissing('drop'));
    expect(kept.current).toBe(true);
    const history = vi.spyOn(window.history, 'replaceState').mockImplementation(() => {
      throw new DOMException('too often', 'SecurityError');
    });
    act(() => screen.current.setMissing('nearest'));
    expect(kept.current).toBe(false);
    storage.mockRestore();
    history.mockRestore();
    act(() => screen.current.setMissing('drop'));
    expect(kept.current).toBe(true);
  });

  it('keeps its edits when a link names the same pair', async () => {
    saveSession(STORED);
    window.history.replaceState({}, '', '/?from=ggd_invasion&to=ezdrummer');
    const screen = await opened();
    expect(screen.current.editor.edits).toEqual(STORED.edits);
    expect(screen.current.presetId).toBe('p1');
  });

  it('leaves out edits of drums this version does not know', async () => {
    saveSession({ ...STORED, ...typed<Pick<Session, 'edits' | 'srcEdits'>>({ edits: { 'kick.main': 35, 'bogus.drum': 40 }, srcEdits: { 24: 'bogus.drum', 26: null } }) });
    const screen = await opened();
    expect(screen.current.editor).toMatchObject({ edits: { 'kick.main': 35 }, srcEdits: { 26: null } });
    expect(Object.keys(screen.current.editor.edits)).toEqual(['kick.main']);
    expect(Object.keys(screen.current.editor.srcEdits)).toEqual(['26']);
    expect(setAside()).toMatchObject([{ edits: { 'kick.main': 35, 'bogus.drum': 40 }, srcEdits: { 24: 'bogus.drum', 26: null } }]);
  });

  it('keeps its edits when the module cannot load', async () => {
    saveSession(STORED);
    const { result } = renderHook(() => useRemapper({ ...RUNTIME, load: () => Promise.reject(new Error('wasm boom')) }));
    await waitFor(() => expect(result.current.catalog.status).toBe('error'));
    expect(loadSession()).toEqual(STORED);
  });

  describe('is written', () => {
    let writes: MockInstance<Storage['setItem']>;
    const sessionWrites = () => writes.mock.calls.filter(([name]) => name === 'midiremap:session').length;

    beforeEach(() => {
      const write = localStorage.setItem.bind(localStorage);
      writes = vi.spyOn(localStorage, 'setItem').mockImplementation(write);
    });
    afterEach(() => writes.mockRestore());

    it('once, when the engines are there', async () => {
      const { result } = renderHook(() => useRemapper(RUNTIME));
      expect(sessionWrites()).toBe(0);
      await waitFor(() => expect(result.current.catalog.status).toBe('ready'));
      expect(sessionWrites()).toBe(1);
    });

    it('not for an opened picker or the note editor, which ask the converter nothing either', async () => {
      const screen = await chosen();
      act(() => screen.current.addFiles([FILE]));
      await waitFor(() => expect(stub.source_advice).toHaveBeenCalled());
      const asked = () => [stub.plan, stub.file_parts, stub.source_advice].map((f) => vi.mocked(f).mock.calls.length);
      const before = [sessionWrites(), ...asked()];
      act(() => screen.current.editor.openPick(KICK));
      act(() => screen.current.openEditor('all', null));
      await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
      expect([sessionWrites(), ...asked()]).toEqual(before);
    });
  });
});

describe('the drum parts of a file', () => {
  const umami = fakeUmami();
  const partEvents = () => umami.mock.calls.filter(([event]) => String(event).startsWith('parts-'));
  const PARTS = typed<PartSummary[]>([
    { part: { track: 1, channel: 1 }, trackName: 'Kit', hits: 12, plays: null },
    { part: { track: 2, channel: 2 }, trackName: 'Bass', hits: 30, plays: null },
  ]);
  const ASKED = { name: 'song.mid', bytes: new Uint8Array([7]) };

  beforeEach(() => {
    vi.mocked(stub.file_parts).mockImplementation((mid) => ({ parts: PARTS, asks: mid[0] === 7 ? { kind: 'noChannelTen' } : null }));
  });

  it('are asked about with the pair, the edits and the settings a conversion reads', async () => {
    const screen = await chosen();
    act(() => screen.current.setMissing('drop'));
    act(() => screen.current.setUnrecognized('keep'));
    playKickOn(screen, note(50));
    act(() => screen.current.addFiles([ASKED]));
    expect(stub.file_parts).toHaveBeenLastCalledWith(ASKED.bytes, 'ggd_invasion', 'ezdrummer', { edits: { 'kick.main': 50 }, srcEdits: {} }, 'drop', 'keep');
  });

  it('are not asked about when a channel is chosen', async () => {
    const screen = await chosen();
    act(() => screen.current.setChannel('all'));
    act(() => screen.current.addFiles([ASKED]));
    expect(screen.current.questions.asked).toEqual([]);
  });

  it('once picked are what the source advice reads', async () => {
    const screen = await chosen();
    act(() => screen.current.addFiles([ASKED]));
    act(() => screen.current.setParts('song.mid', [PARTS[0].part]));
    await waitFor(() => expect(vi.mocked(stub.source_advice).mock.lastCall?.[0]).toEqual([
      { bytes: ASKED.bytes, selection: { parts: [PARTS[0].part] } },
    ]));
  });

  it('send parts-asked once for a file, with how many it has', async () => {
    const screen = await chosen();
    act(() => screen.current.addFiles([ASKED]));
    act(() => screen.current.chooseTgt(engineId('superior_drummer3')));
    expect(partEvents()).toEqual([['parts-asked', { parts: 2 }]]);
  });

  it('send nothing for a file the converter does not ask about', async () => {
    const screen = await chosen();
    act(() => screen.current.addFiles([FILE]));
    expect(partEvents()).toEqual([]);
  });

  it('send parts-offer-taken with how many offered ones are taken, and convert with them', async () => {
    const drums = { track: 1, channel: 10 };
    vi.mocked(stub.remap).mockReturnValue({ kind: 'done', picked: [drums], offers: [PARTS[0]], bytes: new Uint8Array([1]), damage: [], report: REPORT });
    const screen = await converted();
    await act(() => actionsOf(screen.current).alsoConvert(screen.current.questions.offers[0]));
    expect(partEvents()).toEqual([['parts-offer-taken', { parts: 1 }]]);
    expect(vi.mocked(stub.remap).mock.lastCall?.[4]).toEqual({ parts: [PARTS[0].part, drums] });
  });

  it('are on show while a pick is in force, also for a file nothing is asked about', async () => {
    const screen = await chosen();
    const listed = () => screen.current.questions.listed.map((l) => l.file);
    act(() => screen.current.addFiles([FILE]));
    expect(listed()).toEqual([]);
    act(() => screen.current.setParts(FILE.name, [PARTS[0].part]));
    act(() => screen.current.chooseTgt(engineId('superior_drummer3')));
    expect(listed()).toEqual([FILE.name]);
    expect(screen.current.questions.asked).toEqual([]);
    act(() => screen.current.setParts(FILE.name, []));
    expect(listed()).toEqual([]);
  });
});

describe('a conversion that fails', () => {
  const umami = fakeUmami();

  it.each([
    ['the kind of error the module gave', new WasmCallError({ kind: 'badMidi', detail: 'x' }), 'badMidi'],
    ['kind internal for an error the module did not describe', new Error('boom'), 'internal'],
  ])('sends convert-failed with %s', async (_what, reason, kind) => {
    const converter: Converter = { convert: vi.fn().mockRejectedValue(reason), advice: async (_files, _channel, source, target) => advisedOf(source, target, { kind: 'fits' }) };
    const screen = await chosen({ ...RUNTIME, converter });
    act(() => screen.current.addFiles([FILE]));
    await act(() => actionsOf(screen.current).convert());
    expect(umami).toHaveBeenCalledWith('convert-failed', { from: 'ggd_invasion', to: 'ezdrummer', kind });
  });

  it('sends nothing when it was stopped', async () => {
    const converter: Converter = {
      convert: (_files, _setup, _channel, signal) => new Promise((_resolve, reject) => signal?.addEventListener('abort', () => reject(signal.reason))),
      advice: async (_files, _channel, source, target) => advisedOf(source, target, { kind: 'fits' }),
    };
    const screen = await chosen({ ...RUNTIME, converter });
    act(() => screen.current.addFiles([FILE]));
    let run: Promise<void> = Promise.resolve();
    act(() => {
      run = actionsOf(screen.current).convert();
    });
    act(() => screen.current.removeFile('groove.mid'));
    await act(() => run);
    expect(umami).not.toHaveBeenCalled();
  });
});
