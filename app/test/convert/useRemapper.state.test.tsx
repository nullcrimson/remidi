import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import type { BatchResult } from '../../src/convert/run/batch';
import type { Converter } from '../../src/convert/run/converter';
import { useRemapper, type Remapper } from '../../src/convert/useRemapper';
import type { Note, Report, VoicePlan } from '../../src/engine/midiremap';
import { shownTgtPick } from '../picks';
import { RUNTIME } from '../runtime';
import * as stub from '../stubs/wasm';
import { advisedOf, canon, engineId, note, typed } from '../typed';
import { fakeUmami } from '../umami';
import { actionsOf } from './actions';

const KICK = canon('KickMain');
const OWN_NOTE = note(36);
const FILE = { name: 'groove.mid', bytes: new Uint8Array([9]) };
const REPORT = typed<Report>({ unmappedSource: {}, fallbackUsed: {}, dropped: {}, untouched: 0, converted: 1, merged: 0, read: 1, lost: 0 });

type Screen = { current: Remapper };

async function chosen(runtime = RUNTIME): Promise<Screen> {
  const { result } = renderHook(() => useRemapper(runtime));
  await waitFor(() => expect(result.current.catalog.status).toBe('ready'));
  act(() => result.current.chooseSrc(engineId('ggd_invasion')));
  act(() => result.current.chooseTgt(engineId('ezdrummer')));
  act(() => result.current.addFiles([FILE]));
  return result;
}

async function converted(): Promise<Screen> {
  const result = await chosen();
  await act(() => actionsOf(result.current).convert());
  expect(shown(result)).toBe('done');
  return result;
}

const shown = (screen: Screen) => screen.current.conversion.conv.kind;

function playKickOn(screen: Screen, key: Note): void {
  act(() => screen.current.editor.openPick(KICK));
  act(() => screen.current.editor.chooseNote(shownTgtPick(screen.current.editor), key));
}

describe('what a change does to the result on show', () => {
  const umami = fakeUmami();

  beforeEach(() => {
    localStorage.clear();
    vi.mocked(stub.plan).mockReturnValue(typed<VoicePlan[]>([
      { canon: 'KickMain', label: 'Kick', family: 'Kick', srcNotes: [24], defaultTgtNote: 36, outcome: { status: 'direct', note: 36 } },
    ]));
    vi.mocked(stub.remap).mockReturnValue({ kind: 'done', picked: [], offers: [], bytes: new Uint8Array([1]), report: REPORT, damage: [] });
  });

  it('a note edit takes it away, and undoing the edit brings it back without converting again', async () => {
    const screen = await converted();
    playKickOn(screen, note(50));
    expect(shown(screen)).toBe('idle');
    playKickOn(screen, OWN_NOTE);
    expect(shown(screen)).toBe('done');
    expect(stub.remap).toHaveBeenCalledOnce();
  });

  it('a setting changed and set back leaves it gone', async () => {
    const screen = await converted();
    act(() => screen.current.setMissing('drop'));
    act(() => screen.current.setMissing('nearest'));
    expect(shown(screen)).toBe('idle');
  });

  it('choosing the engine already chosen takes it and the edits away', async () => {
    const screen = await chosen();
    playKickOn(screen, note(50));
    await act(() => actionsOf(screen.current).convert());
    act(() => screen.current.chooseSrc(engineId('ggd_invasion')));
    expect([shown(screen), screen.current.editor.edits]).toEqual(['idle', {}]);
  });

  it('opening a preset under the same setup or naming notes the other way keeps it', async () => {
    const screen = await converted();
    act(() => screen.current.setPreset('p1'));
    act(() => screen.current.setOct('c2'));
    expect(shown(screen)).toBe('done');
  });

  it('a note edit while converting lets the run finish, and undoing the edit shows what it made', async () => {
    let finish: (result: BatchResult) => void = () => {};
    const converter: Converter = {
      convert: () => new Promise((resolve) => {
        finish = resolve;
      }),
      advice: async (_files, _channel, source, target) => advisedOf(source, target, { kind: 'fits' }),
    };
    const screen = await chosen({ ...RUNTIME, converter });
    let run: Promise<void> = Promise.resolve();
    act(() => {
      run = actionsOf(screen.current).convert();
    });
    playKickOn(screen, note(50));
    await act(() => {
      finish({ ok: [{ input: FILE, bytes: new Uint8Array([1]), report: REPORT, damage: [], picked: [], offers: [] }], failed: [], asked: [], heavy: false });
      return run;
    });
    expect(shown(screen)).toBe('idle');
    expect(umami).toHaveBeenCalledWith('converted', expect.anything());
    playKickOn(screen, OWN_NOTE);
    expect(shown(screen)).toBe('done');
  });
});

describe('what the screen does on its own', () => {
  let writes: MockInstance<Storage['setItem']>;
  const sessionWrites = () => writes.mock.calls.filter(([name]) => name === 'midiremap:session').length;

  beforeEach(() => {
    localStorage.clear();
    const write = localStorage.setItem.bind(localStorage);
    writes = vi.spyOn(localStorage, 'setItem').mockImplementation(write);
    vi.mocked(stub.plan).mockReturnValue(typed<VoicePlan[]>([
      { canon: 'KickMain', label: 'Kick', family: 'Kick', srcNotes: [24], defaultTgtNote: 36, outcome: { status: 'direct', note: 36 } },
    ]));
  });

  afterEach(() => writes.mockRestore());

  it('writes the session once when it opens and once when the engines are there', async () => {
    const { result } = renderHook(() => useRemapper(RUNTIME));
    expect(sessionWrites()).toBe(1);
    await waitFor(() => expect(result.current.catalog.status).toBe('ready'));
    expect(sessionWrites()).toBe(2);
  });

  it('opening a picker or the note editor writes no session and asks the converter nothing', async () => {
    const screen = await chosen();
    await waitFor(() => expect(stub.source_advice).toHaveBeenCalled());
    const asked = () => [stub.plan, stub.auto_question, stub.source_advice].map((f) => vi.mocked(f).mock.calls.length);
    const before = [sessionWrites(), ...asked()];
    act(() => screen.current.editor.openPick(KICK));
    act(() => screen.current.openEditor('all', null));
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect([sessionWrites(), ...asked()]).toEqual(before);
  });
});
