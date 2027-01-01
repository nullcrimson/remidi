import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSavedMappings } from '../../src/presets/useSavedMappings';
import { MAPPINGS_CAP, readStore } from '../../src/presets/mappings';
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
  return readStore(localStorage.getItem(MAPPINGS_KEY)).items;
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

  it('tells of an entry it cannot read, also after a change has set it aside', () => {
    localStorage.setItem(MAPPINGS_KEY, JSON.stringify([{ id: 'x', name: 'broken' }]));
    const { result } = renderHook(() => useSavedMappings());
    expect(result.current.unreadable).toBe(true);
    act(() => result.current.save(base));
    expect(result.current.unreadable).toBe(true);
    expect(renderHook(() => useSavedMappings()).result.current.unreadable).toBe(false);
  });

  it('tells of an entry another tab left that it cannot read', () => {
    const { result } = renderHook(() => useSavedMappings());
    expect(result.current.unreadable).toBe(false);
    localStorage.setItem(MAPPINGS_KEY, JSON.stringify([{ id: 'x', name: 'broken' }]));
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: MAPPINGS_KEY, storageArea: localStorage })));
    expect(result.current.unreadable).toBe(true);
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

  it('sets an unreadable entry aside once, however often the browser refuses the presets', () => {
    const good = { id: 'x', name: 'old', src: 'a', tgt: 'b', edits: {}, srcEdits: {}, updatedAt: 1 };
    localStorage.setItem(MAPPINGS_KEY, JSON.stringify({ version: 1, items: [good, { id: 'broken' }] }));
    const write = localStorage.setItem.bind(localStorage);
    let full = true;
    const set = vi.spyOn(localStorage, 'setItem').mockImplementation((name, value) => {
      if (full && name === MAPPINGS_KEY) throw new DOMException('full', 'QuotaExceededError');
      write(name, value);
    });
    try {
      const { result: closed } = renderHook(() => useSavedMappings());
      act(() => closed.current.save(base));
      const { result } = renderHook(() => useSavedMappings());
      act(() => result.current.save(base));
      full = false;
      act(() => result.current.save(base));
      expect(result.current.unsaved).toBe(false);
    } finally {
      set.mockRestore();
    }
    const aside = JSON.parse(localStorage.getItem('midiremap:quarantine')!) as { raw: unknown }[];
    expect(aside.map((entry) => entry.raw)).toEqual([{ id: 'broken' }]);
    expect(stored()).toHaveLength(3);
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
        act(() => result.current.add(() => ({ presets: files })));
        expect(set).toHaveBeenCalledOnce();
      } finally {
        set.mockRestore();
      }
      expect(stored().map((m) => m.name)).toEqual(['second', 'first']);
    });

    it('adds only up to the cap', () => {
      const { result } = renderHook(() => useSavedMappings());
      act(() => result.current.add(() => ({ presets: Array.from({ length: MAPPINGS_CAP - 1 }, () => base) })));
      act(() => result.current.add(() => ({ presets: files })));
      expect(stored()).toHaveLength(MAPPINGS_CAP);
      expect(stored()[0].name).toBe('first');
    });

    it('plans each import on the presets kept by then, so two for the last place are not both told they are in', () => {
      const { result } = renderHook(() => useSavedMappings());
      act(() => result.current.add(() => ({ presets: Array.from({ length: MAPPINGS_CAP - 1 }, () => base) })));
      const { add } = result.current;
      const seen: number[] = [];
      act(() => {
        for (const preset of files) add((now) => ({ presets: seen.push(now.length) && now.length < MAPPINGS_CAP ? [preset] : [] }));
      });
      expect(seen).toEqual([MAPPINGS_CAP - 1, MAPPINGS_CAP]);
      expect(stored()).toHaveLength(MAPPINGS_CAP);
    });

    it('writes nothing when no file gave a preset, so an entry it cannot read stays put', () => {
      const raw = JSON.stringify([{ id: 'x', name: 'broken' }]);
      localStorage.setItem(MAPPINGS_KEY, raw);
      const { result } = renderHook(() => useSavedMappings());
      act(() => result.current.add(() => ({ presets: [] })));
      expect(localStorage.getItem(MAPPINGS_KEY)).toBe(raw);
      expect(localStorage.getItem(QUARANTINE_KEY)).toBeNull();
    });
  });

  describe('when another tab changed the presets', () => {
    const named = (name: string) => ({ ...base, name: presetName(name) });
    const names = (mappings: { name: string }[]) => mappings.map((m) => m.name).sort();
    const keep = (name: string) => {
      const { result } = renderHook(() => useSavedMappings());
      act(() => result.current.save(named(name)));
    };
    const tabs = () => ({ here: renderHook(() => useSavedMappings()).result, other: renderHook(() => useSavedMappings()).result });
    const hear = () => act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: MAPPINGS_KEY }));
    });
    const refuseOneWrite = () => vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });

    it('keeps its preset when this tab saves before hearing of it', () => {
      const { here, other } = tabs();
      act(() => other.current.save(named('theirs')));
      act(() => here.current.save(named('mine')));
      expect(names(stored())).toEqual(['mine', 'theirs']);
      expect(names(here.current.mappings)).toEqual(['mine', 'theirs']);
    });

    it('keeps the stored presets when the first read was blocked and a save comes through', () => {
      keep('old');
      const get = vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
        throw new DOMException('blocked', 'SecurityError');
      });
      const { result } = renderHook(() => useSavedMappings());
      get.mockRestore();
      act(() => result.current.save(named('new')));
      expect(names(stored())).toEqual(['new', 'old']);
      expect(result.current.unsaved).toBe(false);
    });

    it('still lists a preset this tab could not store, and stores it with the next change', () => {
      const { here, other } = tabs();
      const set = refuseOneWrite();
      act(() => here.current.save(named('mine')));
      set.mockRestore();
      act(() => other.current.save(named('theirs')));
      hear();
      expect(names(here.current.mappings)).toEqual(['mine', 'theirs']);
      expect(here.current.unsaved).toBe(true);
      act(() => here.current.save(named('next')));
      expect(names(stored())).toEqual(['mine', 'next', 'theirs']);
      expect(here.current.unsaved).toBe(false);
    });

    it('leaves a preset deleted that either tab deleted and neither changed', () => {
      keep('a');
      keep('b');
      const { here, other } = tabs();
      const shown = (name: string) => here.current.mappings.find((m) => m.name === name)!;
      const [a, b] = [shown('a'), shown('b')];
      act(() => other.current.remove(a));
      act(() => here.current.remove(b));
      expect(stored()).toEqual([]);
      expect(here.current.mappings).toEqual([]);
    });

    it('keeps a preset one tab changed though the other deleted it', () => {
      keep('Kit');
      const { here, other } = tabs();
      const [shown] = here.current.mappings;
      act(() => other.current.rename(shown, presetName('Changed')));
      act(() => here.current.remove(shown));
      expect(names(stored())).toEqual(['Changed']);
    });

    it('drops no preset when both tabs filled the last place', () => {
      const { here, other } = tabs();
      act(() => here.current.add(() => ({ presets: Array.from({ length: MAPPINGS_CAP - 1 }, () => base) })));
      hear();
      const set = refuseOneWrite();
      act(() => here.current.save(named('mine')));
      set.mockRestore();
      act(() => other.current.save(named('theirs')));
      act(() => here.current.rename(here.current.mappings[5], presetName('any change')));
      expect(names(stored())).toEqual(expect.arrayContaining(['mine', 'theirs']));
      expect(stored()).toHaveLength(MAPPINGS_CAP + 1);
      act(() => expect(here.current.save(base)).toBeNull());
    });

    it('writes back the presets on screen when storage was emptied without a word', () => {
      const { here } = tabs();
      act(() => here.current.save(named('old')));
      localStorage.clear();
      act(() => here.current.save(named('new')));
      expect(names(stored())).toEqual(['new', 'old']);
    });

    it('forgets the presets another tab cleared', () => {
      const { here } = tabs();
      act(() => here.current.save(named('old')));
      localStorage.clear();
      act(() => {
        window.dispatchEvent(new StorageEvent('storage', { key: null }));
      });
      expect(here.current.mappings).toEqual([]);
      expect(here.current.unsaved).toBe(false);
    });

    it('is seen again when the browser brings back a page it had put away', () => {
      const { here, other } = tabs();
      act(() => other.current.save(named('theirs')));
      act(() => {
        window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
      });
      expect(names(here.current.mappings)).toEqual(['theirs']);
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
      id = result.current.save(base)?.preset.id;
    });
    expect(id).toBe(result.current.mappings[0].id);
  });

  it('updates name and edits of an existing preset', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save(base));
    act(() => result.current.update(result.current.mappings[0], { name: presetName('renamed'), edits: typed<StoredEdits['edits']>({ 'snare1.hit': 40 }) }));
    expect(result.current.mappings[0]).toMatchObject({ name: 'renamed', edits: { 'snare1.hit': 40 } });
  });

  it('renames a preset', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save({ ...base, name: presetName('first') }));
    act(() => result.current.save({ ...base, name: presetName('second') }));
    const target = result.current.mappings[1];
    act(() => result.current.rename(target, presetName('renamed')));
    expect(result.current.mappings[1].name).toBe('renamed');
  });

  it('keeps the order of the presets when one is renamed', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save({ ...base, name: presetName('first') }));
    act(() => result.current.save({ ...base, name: presetName('second') }));
    const target = result.current.mappings[1];
    act(() => result.current.rename(target, presetName('renamed')));
    expect(result.current.mappings[1].id).toBe(target.id);
  });

  it('keeps the recency of a renamed preset', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save({ ...base, name: presetName('first') }));
    act(() => result.current.save({ ...base, name: presetName('second') }));
    const target = result.current.mappings[1];
    act(() => result.current.rename(target, presetName('renamed')));
    expect(result.current.mappings[1].updatedAt).toBe(target.updatedAt);
  });

  it('removes a preset', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save(base));
    act(() => result.current.remove(result.current.mappings[0]));
    expect(result.current.mappings).toEqual([]);
  });

  it('removes a preset from storage', () => {
    const { result } = renderHook(() => useSavedMappings());
    act(() => result.current.save(base));
    act(() => result.current.remove(result.current.mappings[0]));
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
