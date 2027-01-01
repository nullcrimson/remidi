import { useCallback, useEffect, useRef, useState } from 'react';
import type { PresetName } from '../engine/midiremap';
import type { StoredEdits } from '../setup/overrides';
import { track } from '../stats/stats';
import { meet } from '../stats/trouble';
import { quarantine } from '../browser/quarantine';
import { onStoredChange, readStoredStrict, writeStored } from '../browser/storage';
import {
  MAPPINGS_CAP,
  readStore,
  serializeMappings,
  sortByRecent,
  type SavedMapping,
} from './mappings';
import { copyBeside, mergeMappings, sameMapping, sameMappings, type Merged } from './mergeMappings';
import type { PresetContent } from './presetFile';

/** A preset as it is after a change, and whether the browser kept it. */
export interface Changed {
  preset: SavedMapping;
  kept: boolean;
}

export interface SavedMappings {
  mappings: SavedMapping[];
  atCap: boolean;
  /** Returns null when the presets are at the cap. */
  save: (input: PresetContent) => Changed | null;
  /**
   * Stores the presets `plan` makes of those kept at this moment, in one write, so a browser that
   * refuses it keeps none; those past the cap are left out. Returns the plan.
   */
  add: <P extends { presets: PresetContent[] }>(plan: (now: SavedMapping[]) => P) => P;
  /** Changes a preset from the version the visitor `opened`; when it is no longer that version, the result is a copy. */
  update: (opened: SavedMapping, patch: { name?: PresetName } & Partial<StoredEdits>) => Changed;
  /** As `update`, without making the preset the most recent one. */
  rename: (opened: SavedMapping, name: PresetName) => Changed;
  /** Deletes a preset, unless it is no longer the version `shown`. */
  remove: (shown: SavedMapping) => void;
  /** The copy a version this tab could not store became once another tab had changed the same preset, as it was made; else the version itself. */
  follow: (version: SavedMapping) => SavedMapping;
  /** True while the list holds a change the browser has not stored. */
  unsaved: boolean;
  /** True once storage held an entry this version cannot read; it stays true when a change sets that entry aside. */
  unreadable: boolean;
}

/** The presets as this tab shows them, and as storage held them when this tab last read or wrote it. */
interface Kept {
  mine: SavedMapping[];
  base: SavedMapping[];
  copies: Merged['copies'];
  unreadable: boolean;
}

function first(): Kept {
  const read = readStoredStrict('mappings');
  const { items, invalid } = readStore(read === 'blocked' ? null : read.value);
  const base = sortByRecent(items);
  return { mine: base, base, copies: new Map(), unreadable: invalid.length > 0 };
}

const created = ({ name, src, tgt, edits, srcEdits }: PresetContent): SavedMapping => ({
  id: crypto.randomUUID(),
  name,
  src,
  tgt,
  edits,
  srcEdits,
  updatedAt: Date.now(),
});

/**
 * Saved presets, shared with other tabs. Every change is made on what storage holds at that
 * moment, so a tab that has not heard of another's change does not undo it, and nothing is written
 * over presets that could not be read. Entries this version cannot read are quarantined by the
 * next change, not dropped. A change the browser cannot store stays in the list for this session
 * and sets `unsaved`; the next change stores it too.
 */
export function useSavedMappings(): SavedMappings {
  const [kept, setKept] = useState(first);
  const latest = useRef(kept);
  const unsaved = !sameMappings(kept.mine, kept.base);
  const reported = useRef(false);

  useEffect(() => {
    if (!unsaved || reported.current) return;
    reported.current = true;
    track('presets-unsaved');
  }, [unsaved]);

  const show = useCallback((next: Kept) => {
    latest.current = next;
    setKept(next);
  }, []);

  /**
   * Takes in what storage holds now; what this tab could not store stays beside it. Returns the
   * entries this version cannot read, or null when the browser refuses to read. An entry that is
   * gone without a word, as when the browser makes room, deleted no preset: `told` is false then,
   * and the presets on screen stay.
   */
  const refresh = useCallback((told: boolean): unknown[] | null => {
    const read = readStoredStrict('mappings');
    if (read === 'blocked') return null;
    const { items, invalid } = readStore(read.value);
    const { mine, base, copies, unreadable } = latest.current;
    const merged = mergeMappings(told || read.value !== null ? base : [], mine, items);
    show({ mine: merged.mappings, base: items, copies: new Map([...copies, ...merged.copies]), unreadable: unreadable || invalid.length > 0 });
    return invalid;
  }, [show]);

  useEffect(() => onStoredChange('mappings', () => refresh(true)), [refresh]);

  /** Begins a change: the presets as they are now, and the one way to store what they become. */
  const begin = () => {
    const invalid = refresh(false);
    const { mine: now, base, copies, unreadable } = latest.current;
    const store = (next: SavedMapping[]): boolean => {
      const mine = sortByRecent(next);
      const stored = invalid !== null && quarantine(invalid) && writeStored('mappings', serializeMappings(mine));
      if (stored && invalid.length > 0) meet('presets-set-aside');
      show({ mine, base: stored ? mine : base, copies, unreadable });
      return stored;
    };
    return { now, store };
  };

  const save: SavedMappings['save'] = (input) => {
    const { now, store } = begin();
    if (now.length >= MAPPINGS_CAP) return null;
    const preset = created(input);
    return { preset, kept: store([preset, ...now]) };
  };

  const add: SavedMappings['add'] = (plan) => {
    const { now, store } = begin();
    const planned = plan(now);
    const room = Math.max(0, MAPPINGS_CAP - now.length);
    const presets = planned.presets.slice(0, room).map(created).reverse();
    if (presets.length > 0) store([...presets, ...now]);
    return planned;
  };

  const edit = (opened: SavedMapping, patch: Partial<SavedMapping>): Changed => {
    const { now, store } = begin();
    const edited = { ...opened, ...patch };
    const current = now.find((m) => m.id === opened.id);
    const asWanted = current && sameMapping({ ...current, updatedAt: edited.updatedAt }, edited);
    if (current && (asWanted || sameMapping(current, opened))) {
      return { preset: edited, kept: store(now.map((m) => (m === current ? edited : m))) };
    }
    const preset = current ? copyBeside(edited, now) : edited;
    return { preset, kept: store([preset, ...now]) };
  };

  const update: SavedMappings['update'] = (opened, patch) => edit(opened, { ...patch, updatedAt: Date.now() });

  const rename: SavedMappings['rename'] = (opened, name) => edit(opened, { name });

  const remove: SavedMappings['remove'] = (shown) => {
    const { now, store } = begin();
    store(now.filter((m) => m.id !== shown.id || !sameMapping(m, shown)));
  };

  const follow: SavedMappings['follow'] = (version) => {
    const copy = kept.copies.get(version);
    return copy ? follow(copy) : version;
  };

  return {
    mappings: kept.mine,
    atCap: kept.mine.length >= MAPPINGS_CAP,
    save,
    add,
    update,
    rename,
    remove,
    follow,
    unsaved,
    unreadable: kept.unreadable,
  };
}
