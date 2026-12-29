import { useState } from 'react';
import type { EnginePair } from '../engine/enginePair';
import { uniqueName, type SavedMapping } from './mappings';
import type { Overrides, PresetName } from '../engine/midiremap';
import { editCount } from '../setup/overrides';
import type { NoticeLine } from '../ui/notice';
import { skippedNotice } from './presetImport';
import { sameMapping } from './mergeMappings';
import type { SavedMappings } from './useSavedMappings';
import { track } from '../stats/stats';

/** What the preset actions read from and change on the screen. */
export interface PresetSetup extends Overrides {
  loadMapping: (m: SavedMapping) => number;
  setPreset: (id: string | null) => void;
  openEditor: () => void;
}

/**
 * Presets as the screen uses them: save and update from the open pair and its edits,
 * duplicate, load (saying which edits were skipped) and open for editing. An update starts from
 * the version of the preset this page opened, not from what another tab made of it since.
 */
export function usePresetActions(
  setup: PresetSetup,
  saved: SavedMappings,
  notify: (lines: NoticeLine[] | null) => void,
) {
  const { edits, srcEdits, loadMapping, setPreset, openEditor } = setup;
  const [opened, setOpened] = useState<ReadonlyMap<string, SavedMapping>>(
    () => new Map(saved.mappings.map((m) => [m.id, m])),
  );
  const nowOpen = (m: SavedMapping) => setOpened((before) => new Map(before).set(m.id, m));
  /** The version of `m` this page opened, or the copy the app made of one, as it was made. */
  const versionOf = (m: SavedMapping) =>
    opened.get(m.id) ?? [...opened.values()].map(saved.follow).find((version) => version.id === m.id) ?? m;
  const apply = (m: SavedMapping) => {
    nowOpen(m);
    const skipped = skippedNotice(m.name, loadMapping(m));
    notify(skipped && [{ message: skipped }]);
  };
  const load = (m: SavedMapping) => {
    track('preset-loaded');
    apply(m);
  };
  const reportSaved = (how: 'new' | 'update', stored: boolean) =>
    track('preset-saved', { how, stored, edits: editCount(setup) });
  return {
    open: (id: string | null) => {
      const version = id === null ? undefined : opened.get(id);
      const now = version ? saved.follow(version).id : id;
      return saved.mappings.find((m) => m.id === now);
    },
    save: (pair: EnginePair, name: PresetName) => {
      const changed = saved.save({ name, ...pair, edits, srcEdits });
      if (changed === null) return;
      reportSaved('new', changed.kept);
      nowOpen(changed.preset);
      setPreset(changed.preset.id);
    },
    update: (m: SavedMapping, name: PresetName) => {
      const { preset, kept } = saved.update(versionOf(m), { name, edits, srcEdits });
      reportSaved('update', kept);
      nowOpen(preset);
      setPreset(preset.id);
    },
    rename: (m: SavedMapping, name: PresetName) => {
      const { preset } = saved.rename(m, name);
      if (preset.id === m.id && sameMapping(versionOf(m), m)) nowOpen(preset);
    },
    duplicate: (m: SavedMapping) =>
      saved.save({
        name: uniqueName(m.name, saved.mappings.map((other) => other.name)),
        src: m.src,
        tgt: m.tgt,
        edits: m.edits,
        srcEdits: m.srcEdits,
      }),
    load,
    edit: (m: SavedMapping) => {
      apply(m);
      openEditor();
    },
  };
}
