import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readStore, serializeMappings, type SavedMapping } from '../../src/presets/mappings';
import { usePresetActions } from '../../src/presets/usePresetActions';
import { useSavedMappings } from '../../src/presets/useSavedMappings';
import type { Edits } from '../../src/setup/overrides';
import { canon, enginePair, presetName, typed } from '../typed';

const KEY = 'midiremap:mappings';
const PAIR = enginePair('ggd_invasion', 'ezdrummer');

const kick = (note: number) => typed<Edits>({ 'kick.main': note });
const kit = typed<SavedMapping>({ id: 'kit', name: presetName('Kit'), src: PAIR.src, tgt: PAIR.tgt, edits: kick(39), srcEdits: {}, updatedAt: 1 });

/** What storage holds: each preset's name and its kick. */
const stored = () => Object.fromEntries(readStore(localStorage.getItem(KEY)).items.map((m) => [m.name, typed<{ 'kick.main'?: number }>(m.edits)['kick.main']]));

/** One page: the presets and the open setup, wired as the app wires them. */
function tab() {
  const { result } = renderHook(() => {
    const [edits, setEdits] = useState<Edits>({});
    const [presetId, setPreset] = useState<string | null>(null);
    const saved = useSavedMappings();
    const setup = {
      edits,
      srcEdits: {},
      vocabulary: new Map([['kick.main', canon('kick.main')]]),
      setPreset,
      loadMapping: (m: SavedMapping) => {
        setEdits(typed<Edits>(m.edits));
        setPreset(m.id);
        return 0;
      },
      openEditor: () => {},
    };
    const actions = usePresetActions(setup, saved, () => {});
    return { saved, actions, setEdits, open: actions.open(presetId) };
  });
  return {
    load: (name = 'Kit') => act(() => result.current.actions.load(result.current.saved.mappings.find((m) => m.name === name)!)),
    draft: (note: number) => act(() => result.current.setEdits(kick(note))),
    update: () => act(() => result.current.actions.update(result.current.open!, result.current.open!.name)),
    save: (name: string) => act(() => result.current.actions.save(PAIR, presetName(name))),
    rename: (m: SavedMapping, name: string) => act(() => result.current.actions.rename(m, presetName(name))),
    duplicate: (name: string) => act(() => result.current.actions.duplicate(result.current.saved.mappings.find((m) => m.name === name)!)),
    remove: (m: SavedMapping) => act(() => result.current.saved.remove(m)),
    shown: () => result.current.saved.mappings,
    open: () => result.current.open?.name,
    unsaved: () => result.current.saved.unsaved,
  };
}

const hear = () => act(() => {
  window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
});

describe('a preset open in two tabs', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(KEY, serializeMappings([kit]));
  });

  describe.each([
    ['heard of', hear],
    ['did not hear of', () => {}],
  ])('when the second tab %s the first one\'s save', (_, between) => {
    it('keeps both edits, the later one as a copy that is open', () => {
      const [a, b] = [tab(), tab()];
      a.load();
      b.load();
      a.draft(40);
      b.draft(50);
      a.update();
      between();
      b.update();
      expect(stored()).toEqual({ Kit: 40, 'Kit copy': 50 });
      expect(b.open()).toBe('Kit copy');
    });

    it('keeps an edit beside a new name', () => {
      const [a, b] = [tab(), tab()];
      b.load();
      b.draft(50);
      a.rename(a.shown()[0], 'Renamed');
      between();
      b.update();
      expect(stored()).toMatchObject({ Renamed: 39 });
      expect(Object.values(stored())).toEqual(expect.arrayContaining([39, 50]));
    });

    it('keeps both new names', () => {
      const [a, b] = [tab(), tab()];
      const seen = b.shown()[0];
      a.rename(a.shown()[0], 'Kit A');
      between();
      b.rename(seen, 'Kit B');
      expect(stored()).toEqual({ 'Kit A': 39, 'Kit B': 39 });
    });

    it('makes no copy when both gave it the same name', () => {
      const [a, b] = [tab(), tab()];
      const seen = b.shown()[0];
      a.rename(a.shown()[0], 'Same');
      between();
      b.rename(seen, 'Same');
      expect(stored()).toEqual({ Same: 39 });
    });
  });

  it('goes on in the copy, leaving the other tab\'s version alone', () => {
    const [a, b] = [tab(), tab()];
    a.load();
    b.load();
    a.draft(40);
    b.draft(50);
    a.update();
    hear();
    b.update();
    b.draft(51);
    b.update();
    expect(stored()).toEqual({ Kit: 40, 'Kit copy': 51 });
  });

  it('makes no copy of a preset one tab updates again and again', () => {
    const a = tab();
    a.load();
    for (const note of [40, 41, 42]) {
      a.draft(note);
      a.update();
      hear();
    }
    a.rename(a.shown()[0], 'Kit two');
    hear();
    a.draft(43);
    a.update();
    expect(stored()).toEqual({ 'Kit two': 43 });
  });

  it('replaces the other tab\'s version once the visitor has opened that one', () => {
    const [a, b] = [tab(), tab()];
    b.load();
    a.load();
    a.draft(40);
    a.update();
    hear();
    b.load();
    b.draft(50);
    b.update();
    expect(stored()).toEqual({ Kit: 50 });
  });

  it('keeps both when the first save was refused, the other tab saved and the visitor tries again', () => {
    const [a, b] = [tab(), tab()];
    a.load();
    b.load();
    a.draft(40);
    b.draft(50);
    const set = vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    a.update();
    set.mockRestore();
    expect(a.unsaved()).toBe(true);
    b.update();
    hear();
    expect(a.open()).toBe('Kit copy');
    a.update();
    expect(stored()).toEqual({ Kit: 50, 'Kit copy': 40 });
    expect(a.unsaved()).toBe(false);
  });

  describe('once a refused save became a copy that another change stored', () => {
    /** Tab a's update was refused, tab b saved the same preset, and a's version is stored as 'Kit copy' since. */
    const copied = () => {
      const [a, b] = [tab(), tab()];
      a.load();
      b.load();
      a.draft(40);
      b.draft(50);
      const set = vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
        throw new DOMException('full', 'QuotaExceededError');
      });
      a.update();
      set.mockRestore();
      b.update();
      hear();
      a.duplicate('Kit');
      hear();
      return { a, b };
    };
    const versions = () => readStore(localStorage.getItem(KEY)).items.map((m) => typed<{ 'kick.main'?: number }>(m.edits)['kick.main']).sort();

    it.each([['heard of', hear], ['did not hear of', () => {}]])('keeps what the other tab then made of the copy when the first %s it', (_, between) => {
      const { a, b } = copied();
      a.draft(41);
      b.load('Kit copy');
      b.draft(43);
      b.update();
      between();
      a.update();
      expect(versions()).toEqual([41, 43, 50, 50]);
      a.draft(42);
      a.update();
      expect(versions()).toEqual([42, 43, 50, 50]);
    });

    it('makes no further copy when only this tab goes on', () => {
      const { a } = copied();
      a.rename(a.shown().find((m) => m.name === 'Kit copy')!, 'Mine');
      hear();
      a.draft(41);
      a.update();
      expect(versions()).toEqual([41, 50, 50]);
      expect(a.open()).toBe('Mine');
    });
  });

  it('keeps an update of a preset the other tab deleted', () => {
    const [a, b] = [tab(), tab()];
    b.load();
    b.draft(50);
    a.remove(a.shown()[0]);
    b.update();
    expect(stored()).toEqual({ Kit: 50 });
  });

  it('lists a new preset first when the clock has not moved', () => {
    vi.useFakeTimers({ now: kit.updatedAt });
    try {
      const a = tab();
      a.save('Second');
      a.save('Third');
      hear();
      expect(a.shown().map((m) => m.name)).toEqual(['Third', 'Second', 'Kit']);
    } finally {
      vi.useRealTimers();
    }
  });
});
