import { useEffect, useRef, useState } from 'react';
import type { PresetName } from '../engine/midiremap';
import type { StoredEdits } from '../setup/overrides';
import { track } from '../stats/stats';
import { readStoredStrict, writeStored } from '../browser/storage';
import { useStored, type StoredForm } from '../browser/useStored';
import {
  MAPPINGS_CAP,
  parseMappings,
  quarantine,
  readStore,
  serializeMappings,
  sortByRecent,
  type SavedMapping,
} from './mappings';
import type { PresetContent } from './presetFile';

export interface SavedMappings {
  mappings: SavedMapping[];
  atCap: boolean;
  /** Stores a new preset; returns its id and whether the browser kept it, or null at the cap. */
  save: (preset: PresetContent) => { id: string; kept: boolean } | null;
  /** Stores presets in one write, so a browser that refuses it keeps none; those past the cap are left out. */
  add: (presets: PresetContent[]) => void;
  /** Returns whether the browser kept the change. */
  update: (id: string, patch: { name?: PresetName } & Partial<StoredEdits>) => boolean;
  rename: (id: string, name: PresetName) => void;
  remove: (id: string) => void;
  /** True after a change the browser could not store, until a later change is stored. */
  unsaved: boolean;
}

const PRESETS: StoredForm<SavedMapping[]> = {
  read: (raw) => sortByRecent(parseMappings(raw)),
  write: (key, mappings) => {
    const current = readStoredStrict(key);
    if (current === 'blocked') return false;
    return quarantine(readStore(current.value).invalid) && writeStored(key, serializeMappings(mappings));
  },
};

const created = ({ name, src, tgt, edits, srcEdits }: PresetContent): SavedMapping => ({
  id: crypto.randomUUID(),
  name,
  src,
  tgt,
  edits,
  srcEdits,
  updatedAt: Date.now(),
});

const withPreset = (mappings: SavedMapping[], preset: SavedMapping): SavedMapping[] =>
  mappings.length >= MAPPINGS_CAP ? mappings : sortByRecent([preset, ...mappings]);

/**
 * Saved presets, shared with other tabs. Entries this version cannot read are quarantined by
 * the next change, not dropped. A change the browser cannot store stays in the list for this
 * session and sets `unsaved`.
 */
export function useSavedMappings(): SavedMappings {
  const [mappings, changeStored] = useStored('mappings', PRESETS);
  const [unsaved, setUnsaved] = useState(false);
  const reported = useRef(false);

  useEffect(() => {
    if (!unsaved || reported.current) return;
    reported.current = true;
    track('presets-unsaved');
  }, [unsaved]);

  const change = (step: (now: SavedMapping[]) => SavedMapping[]) => {
    const kept = changeStored(step);
    setUnsaved(!kept);
    return kept;
  };

  const save: SavedMappings['save'] = (input) => {
    if (mappings.length >= MAPPINGS_CAP) return null;
    const preset = created(input);
    return { id: preset.id, kept: change((now) => withPreset(now, preset)) };
  };

  const add: SavedMappings['add'] = (presets) => {
    if (presets.length > 0) change((now) => presets.map(created).reduce(withPreset, now));
  };

  const update: SavedMappings['update'] = (id, patch) =>
    change((now) =>
      sortByRecent(
        now.map((m) =>
          m.id === id
            ? {
                ...m,
                name: patch.name ?? m.name,
                edits: patch.edits ?? m.edits,
                srcEdits: patch.srcEdits ?? m.srcEdits,
                updatedAt: Date.now(),
              }
            : m,
        ),
      ));

  const rename: SavedMappings['rename'] = (id, name) => {
    change((now) => now.map((m) => (m.id === id ? { ...m, name } : m)));
  };

  const remove: SavedMappings['remove'] = (id) => {
    change((now) => now.filter((m) => m.id !== id));
  };

  return { mappings, atCap: mappings.length >= MAPPINGS_CAP, save, add, update, rename, remove, unsaved };
}
