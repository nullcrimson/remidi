import { act, renderHook } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadSession, saveSession } from '../src/convert/selection/session';
import { buildOf } from '../src/browser/build';
import { quarantine } from '../src/browser/quarantine';
import { instant } from '../src/browser/time';
import { browserTab, updateCheck } from '../src/browser/update';
import { useFavorites } from '../src/engine-picker/useFavorites';
import { readOffer, writeOffer } from '../src/static-pages/localeOffer';
import { useSavedMappings } from '../src/presets/useSavedMappings';
import { askAfterDownload, rememberTip } from '../src/tip/tipAsk';
import { presetName } from './typed';

const HERE = dirname(fileURLToPath(import.meta.url));

/** What the release of 2026-12 stores, word for word: visitors' browsers hold it, so later releases read it. */
const recorded = (name: string) => readFileSync(join(HERE, 'stored', `${name}.json`), 'utf8').trimEnd();

describe('what visitors have stored', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => vi.useRealTimers());

  it('reads a session and writes it back the same', () => {
    localStorage.setItem('midiremap:session', recorded('session'));
    const session = loadSession();
    localStorage.clear();
    saveSession(session, { engines: [], vocabulary: new Map() });
    expect(localStorage.getItem('midiremap:session')).toBe(recorded('session'));
  });

  it('reads saved mappings and writes them back the same', () => {
    localStorage.setItem('midiremap:mappings', recorded('mappings'));
    const { result } = renderHook(() => useSavedMappings());
    const [newest] = result.current.mappings;
    localStorage.clear();
    act(() => result.current.rename(newest, presetName('My kit')));
    expect(localStorage.getItem('midiremap:mappings')).toBe(recorded('mappings'));
  });

  it('adds to quarantined entries in the recorded form', () => {
    const entries = JSON.parse(recorded('quarantine')) as { at: number; raw: unknown }[];
    const added = entries[entries.length - 1];
    localStorage.setItem('midiremap:quarantine', JSON.stringify(entries.slice(0, -1)));
    vi.useFakeTimers({ now: added.at });
    quarantine([added.raw]);
    expect(localStorage.getItem('midiremap:quarantine')).toBe(recorded('quarantine'));
  });

  it.each(['from', 'to'] as const)('reads the starred %s engines and writes them back the same', (scope) => {
    localStorage.setItem(`midiremap:favorites:${scope}`, recorded('favorites'));
    const { result } = renderHook(() => useFavorites(scope));
    localStorage.clear();
    act(() => result.current.toggleFavorite('bfd3'));
    act(() => result.current.toggleFavorite('bfd3'));
    expect(localStorage.getItem(`midiremap:favorites:${scope}`)).toBe(recorded('favorites'));
  });

  it('reads the tip record and writes it back the same', () => {
    const tip = JSON.parse(recorded('tip')) as { downloads: number; tippedAt: number };
    localStorage.setItem('midiremap:tip', recorded('tip'));
    rememberTip(instant(tip.tippedAt));
    expect(localStorage.getItem('midiremap:tip')).toBe(recorded('tip'));
  });

  it('counts a download on the tip record, asking neither soon after a tip nor soon after an ask', () => {
    const tip = JSON.parse(recorded('tip')) as { downloads: number; shownAt: number; tippedAt: number };
    localStorage.setItem('midiremap:tip', recorded('tip'));
    expect(askAfterDownload(instant(tip.tippedAt + 2 * 86_400_000))).toBe(false);
    localStorage.setItem('midiremap:tip', JSON.stringify({ ...tip, tippedAt: null }));
    expect(askAfterDownload(instant(tip.shownAt + 1))).toBe(false);
  });

  it('reads the language offer and writes it back the same', () => {
    localStorage.setItem('midiremap:locale-offer', recorded('locale-offer'));
    const offer = readOffer();
    localStorage.clear();
    writeOffer(offer!);
    expect(localStorage.getItem('midiremap:locale-offer')).toBe(recorded('locale-offer'));
  });

  it('reads the note a reload left and leaves the same one', async () => {
    const note = JSON.parse(recorded('update')) as { was: string; to: string; from: string };
    const was = buildOf(note.was)!;
    const to = buildOf(note.to)!;
    sessionStorage.setItem('midiremap:update', recorded('update'));
    expect(updateCheck(to, browserTab()).applied).toEqual({ from: note.from, result: 'landed' });
    expect(sessionStorage.getItem('midiremap:update')).toBeNull();

    const check = updateCheck(was, { ...browserTab(), published: () => Promise.resolve({ build: to }), tag: note.from });
    const stop = check.watch();
    await vi.waitFor(() => expect(check.outdated()?.latest).toBe(to));
    check.reloading();
    stop();
    expect(sessionStorage.getItem('midiremap:update')).toBe(recorded('update'));
  });
});
