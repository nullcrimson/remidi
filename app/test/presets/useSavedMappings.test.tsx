import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSavedMappings } from '../../src/presets/useSavedMappings';
import { MAPPINGS_CAP, parseMappings } from '../../src/presets/mappings';
import type { StoredEdits } from '../../src/setup/overrides';
import { engineId, presetName, typed } from '../typed';
import { storedName } from '../../src/browser/storage';

const MAPPINGS_KEY = storedName('mappings');
const QUARANTINE_KEY = storedName('quarantine');

const base = {
  name: presetName('GGD→EZ'),
  src: engineId('ggd_invasion'),
  tgt: engineId('ezdrummer'),
  edits: typed<StoredEdits['edits']>({ 'kick.main': 36 }),
  srcEdits: { 60: 'china.1.hit' },
};

function stored() {
  return parseMappings(localStorage.getItem(MAPPINGS_KEY));
}

describe('useSavedMappings', () => {
  beforeEach(() => localStorage.clear());

  it('does not write on mount, so data it cannot read survives', () => {
    const raw = JSON.stringify([{ id: 'x', name: 'broken' }]);
    localStorage.setItem(MAPPINGS_KEY, raw);
    renderHook(() => useSavedMappings());
    expect(localStorage.getItem(MAPPINGS_KEY)).toBe(raw);
  });

  it('writes only the readable entries on the next write', () => {
    localStorage.setItem(MAPPINGS_KEY, JSON.stringify([{ id: 'x', name: 'broken' }]));
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save(base));
    const envelope = JSON.parse(localStorage.getItem(MAPPINGS_KEY)!);
    expect(envelope.version).toBe(1);
    expect(envelope.items).toHaveLength(1);
  });

  it('moves unreadable entries to quarantine on the next write', () => {
    localStorage.setItem(MAPPINGS_KEY, JSON.stringify([{ id: 'x', name: 'broken' }]));
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save(base));
    const quarantine = JSON.parse(localStorage.getItem(QUARANTINE_KEY)!);
    expect(quarantine).toHaveLength(1);
    expect(quarantine[0].raw).toEqual({ id: 'x', name: 'broken' });
    expect(typeof quarantine[0].at).toBe('number');
  });

  it('keeps a preset the browser could not store in the list', () => {
    const set = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    try {
      const { result } = renderHook(() => useSavedMappings());
      act(() => result.current.save(base));
      expect(result.current.mappings.map((m) => m.name)).toEqual([base.name]);
    } finally {
      set.mockRestore();
    }
  });

  it('reports a preset the browser could not store as unsaved', () => {
    const set = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    try {
      const { result } = renderHook(() => useSavedMappings());
      act(() => result.current.save(base));
      expect(result.current.unsaved).toBe(true);
    } finally {
      set.mockRestore();
    }
  });

  it('stays unsaved, not doubled, after a second failed save', () => {
    const set = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    try {
      const { result } = renderHook(() => useSavedMappings());
      act(() => result.current.save(base));
      act(() => result.current.save({ ...base, name: presetName('second') }));
      expect(result.current.unsaved).toBe(true);
    } finally {
      set.mockRestore();
    }
  });

  it('is saved again after a save that reached storage', () => {
    const set = vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    try {
      const { result } = renderHook(() => useSavedMappings());
      act(() => result.current.save(base));
      act(() => result.current.save({ ...base, name: presetName('second') }));
      expect(result.current.unsaved).toBe(false);
    } finally {
      set.mockRestore();
    }
  });

  it('is not unsaved when the preset is stored', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save(base));
    expect(result.current.unsaved).toBe(false);
  });

  describe('when the browser blocks reading the presets', () => {
    const stored = JSON.stringify({ version: 1, items: [{ id: 'x', name: 'old', src: 'a', tgt: 'b', edits: {}, srcEdits: {}, updatedAt: 1 }] });
    const blockReads = () => {
      const realGet = localStorage.getItem.bind(localStorage);
      return vi.spyOn(localStorage, 'getItem').mockImplementation((name) => {
        if (name === MAPPINGS_KEY) throw new DOMException('blocked', 'SecurityError');
        return realGet(name);
      });
    };

    it('leaves the stored presets untouched on a save', () => {
      localStorage.setItem(MAPPINGS_KEY, stored);
      const get = blockReads();
      try {
        const { result } = renderHook(() => useSavedMappings());
        act(() => result.current.save(base));
      } finally {
        get.mockRestore();
      }
      expect(localStorage.getItem(MAPPINGS_KEY)).toBe(stored);
    });

    it('reports the save as unsaved', () => {
      localStorage.setItem(MAPPINGS_KEY, stored);
      const get = blockReads();
      try {
        const { result } = renderHook(() => useSavedMappings());
        act(() => result.current.save(base));
        expect(result.current.unsaved).toBe(true);
      } finally {
        get.mockRestore();
      }
    });
  });

  describe('adding imported presets', () => {
    const files = [{ ...base, name: presetName('first') }, { ...base, name: presetName('second') }];

    it('stores them all in one write, the last file on top', () => {
      const { result } = renderHook(() => useSavedMappings());
      const set = vi.spyOn(localStorage, 'setItem');
      try {
        act(() => result.current.add(files));
        expect(set).toHaveBeenCalledOnce();
      } finally {
        set.mockRestore();
      }
      expect(stored().map((m) => m.name)).toEqual(['second', 'first']);
    });

    it('adds only up to the cap', () => {
      const { result } = renderHook(() => useSavedMappings());
      act(() => result.current.add(Array.from({ length: MAPPINGS_CAP - 1 }, () => base)));
      act(() => result.current.add(files));
      expect(stored()).toHaveLength(MAPPINGS_CAP);
      expect(stored()[0].name).toBe('first');
    });

    it('writes nothing when no file gave a preset, so an entry it cannot read stays put', () => {
      const raw = JSON.stringify([{ id: 'x', name: 'broken' }]);
      localStorage.setItem(MAPPINGS_KEY, raw);
      const { result } = renderHook(() => useSavedMappings());
      act(() => result.current.add([]));
      expect(localStorage.getItem(MAPPINGS_KEY)).toBe(raw);
      expect(localStorage.getItem(QUARANTINE_KEY)).toBeNull();
    });
  });

  it('picks up presets another tab saved', () => {
    const { result } = renderHook(() => useSavedMappings());
    const other = renderHook(() => useSavedMappings());
    act(() => other.result.current.save(base));
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: MAPPINGS_KEY }));
    });
    expect(result.current.mappings.map((m) => m.name)).toEqual([base.name]);
  });

  it('starts empty', () => {
    const { result } = renderHook(() => useSavedMappings());
    expect(result.current.mappings).toEqual([]);
    expect(result.current.atCap).toBe(false);
  });

  it('saves a mapping', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save(base));
    expect(result.current.mappings).toHaveLength(1);
    expect(result.current.mappings[0]).toMatchObject(base);
    expect(result.current.mappings[0].id).toBeTruthy();
  });

  it('persists a saved mapping', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save(base));
    expect(stored()).toHaveLength(1);
  });

  it('returns the id of a saved preset', () => {
    const { result } = renderHook(() => useSavedMappings());
    let id: string | undefined;
    act(() => {
      id = result.current.save(base)?.id;
    });
    expect(id).toBe(result.current.mappings[0].id);
  });

  it('updates name and edits of an existing preset', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save(base));
    const id = result.current.mappings[0].id;
    act(() => result.current.update(id, { name: presetName('renamed'), edits: typed<StoredEdits['edits']>({ 'snare1.hit': 40 }) }));
    expect(result.current.mappings[0]).toMatchObject({ name: 'renamed', edits: { 'snare1.hit': 40 } });
  });

  it('renames a preset', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save({ ...base, name: presetName('first') }));
    act(() => result.current.save({ ...base, name: presetName('second') }));
    const target = result.current.mappings[1];
    act(() => result.current.rename(target.id, presetName('renamed')));
    expect(result.current.mappings[1].name).toBe('renamed');
  });

  it('keeps the order of the presets when one is renamed', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save({ ...base, name: presetName('first') }));
    act(() => result.current.save({ ...base, name: presetName('second') }));
    const target = result.current.mappings[1];
    act(() => result.current.rename(target.id, presetName('renamed')));
    expect(result.current.mappings[1].id).toBe(target.id);
  });

  it('keeps the recency of a renamed preset', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save({ ...base, name: presetName('first') }));
    act(() => result.current.save({ ...base, name: presetName('second') }));
    const target = result.current.mappings[1];
    act(() => result.current.rename(target.id, presetName('renamed')));
    expect(result.current.mappings[1].updatedAt).toBe(target.updatedAt);
  });

  it('removes a preset', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save(base));
    const id = result.current.mappings[0].id;
    act(() => result.current.remove(id));
    expect(result.current.mappings).toEqual([]);
  });

  it('removes a preset from storage', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save(base));
    const id = result.current.mappings[0].id;
    act(() => result.current.remove(id));
    expect(stored()).toEqual([]);
  });

  it('reloads persisted mappings in a fresh hook', () => {
    const first = renderHook(() => useSavedMappings());
    act(() => first.result.current.save(base));
    const second = renderHook(() => useSavedMappings());
    expect(second.result.current.mappings[0]).toMatchObject(base);
  });

  it('reports the cap once it is reached', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => {
      for (let i = 0; i < MAPPINGS_CAP; i++) result.current.save({ ...base, name: presetName(`m${i}`) });
    });
    expect(result.current.mappings).toHaveLength(MAPPINGS_CAP);
    expect(result.current.atCap).toBe(true);
  });

  it('blocks saving beyond the cap', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => {
      for (let i = 0; i < MAPPINGS_CAP; i++) result.current.save({ ...base, name: presetName(`m${i}`) });
    });
    act(() => result.current.save({ ...base, name: presetName('overflow') }));
    expect(result.current.mappings).toHaveLength(MAPPINGS_CAP);
    expect(result.current.mappings.some((m) => m.name === 'overflow')).toBe(false);
  });
});
