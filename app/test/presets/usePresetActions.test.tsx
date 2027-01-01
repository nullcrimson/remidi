import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { usePresetActions, type PresetSetup } from '../../src/presets/usePresetActions';
import type { SavedMappings } from '../../src/presets/useSavedMappings';
import type { SavedMapping } from '../../src/presets/mappings';
import { ENGLISH } from '../../src/locale/i18n';
import type { NoticeLine } from '../../src/ui/notice';
import { canon, enginePair, presetName, typed } from '../typed';

const { t } = ENGLISH;

const kit = typed<SavedMapping>({
  id: 'p1',
  name: presetName('My kit'),
  src: 'ggd_invasion',
  tgt: 'ezdrummer',
  edits: { 'kick.main': 35 },
  srcEdits: { 24: 'snare1.hit' },
  updatedAt: 1,
});

function arrange(skipped = 0, mappings = [kit]) {
  const saved: SavedMappings = {
    mappings,
    atCap: false,
    save: vi.fn(() => ({ preset: { ...kit, id: 'new-id' }, kept: true })),
    add: vi.fn(),
    update: vi.fn((preset: SavedMapping) => ({ preset, kept: true })),
    rename: vi.fn((preset: SavedMapping) => ({ preset, kept: true })),
    follow: (version) => version,
    remove: vi.fn(),
    unsaved: false,
    unreadable: false,
  };
  const setup = typed<PresetSetup>({
    edits: { 'china.1.hit': 52 },
    srcEdits: { 60: null },
    vocabulary: new Map(['kick.main', 'china.1.hit', 'snare1.hit'].map((key) => [key, canon(key)])),
    loadMapping: vi.fn(() => skipped),
    setPreset: vi.fn(),
    openEditor: vi.fn(),
  });
  const notify = vi.fn();
  const { result } = renderHook(() => usePresetActions(setup, saved, notify));
  return { actions: result.current, saved, setup, notify };
}

describe('usePresetActions', () => {
  it('saves the open pair and its edits as a new preset', () => {
    const { actions, saved } = arrange();
    actions.save(enginePair('ggd_invasion', 'ezdrummer'), presetName('Mine'));
    expect(saved.save).toHaveBeenCalledWith({
      name: 'Mine',
      src: 'ggd_invasion',
      tgt: 'ezdrummer',
      edits: { 'china.1.hit': 52 },
      srcEdits: { 60: null },
    });
  });

  it('marks a newly saved preset open', () => {
    const { actions, setup } = arrange();
    actions.save(enginePair('ggd_invasion', 'ezdrummer'), presetName('Mine'));
    expect(setup.setPreset).toHaveBeenCalledWith('new-id');
  });

  it('keeps the edits of drums it does not know through an update, unless their note is edited anew', () => {
    const newer = typed<SavedMapping>({ ...kit, edits: { 'kick.main': 35, 'future.hit': 70 }, srcEdits: { 25: 'future.hit', 60: 'future.hit' } });
    const { actions, saved } = arrange(1, [newer]);
    actions.update(newer, newer.name);
    expect(saved.update).toHaveBeenCalledWith(newer, {
      name: 'My kit',
      edits: { 'china.1.hit': 52, 'future.hit': 70 },
      srcEdits: { 25: 'future.hit', 60: null },
    });
  });

  it('updates a preset with the current edits under its new name', () => {
    const { actions, saved } = arrange();
    actions.update(kit, presetName('Renamed'));
    expect(saved.update).toHaveBeenCalledWith(kit, {
      name: 'Renamed',
      edits: { 'china.1.hit': 52 },
      srcEdits: { 60: null },
    });
  });

  it('duplicates a preset as a copy', () => {
    const { actions, saved } = arrange();
    actions.duplicate(kit);
    expect(saved.save).toHaveBeenCalledWith({
      name: 'My kit copy',
      src: kit.src,
      tgt: kit.tgt,
      edits: kit.edits,
      srcEdits: kit.srcEdits,
    });
  });

  it('numbers the second copy of a preset', () => {
    const { actions, saved } = arrange(0, [kit, { ...kit, id: 'p2', name: presetName('My kit copy') }]);
    actions.duplicate(kit);
    expect(vi.mocked(saved.save).mock.lastCall?.[0].name).toBe('My kit copy 2');
  });

  it('loads a preset', () => {
    const { actions, setup } = arrange(2);
    actions.load(kit);
    expect(setup.loadMapping).toHaveBeenCalledWith(kit);
  });

  it('says how many edits a loaded preset skipped', () => {
    const { actions, notify } = arrange(2);
    actions.load(kit);
    expect(notify.mock.lastCall?.[0].map((l: NoticeLine) => ('message' in l ? t(l.message) : l))).toEqual([
      "2 edits in 'My kit' use drums this version doesn't know; skipped.",
    ]);
  });

  it('does not open the editor when a preset loads', () => {
    const { actions, setup } = arrange(2);
    actions.load(kit);
    expect(setup.openEditor).not.toHaveBeenCalled();
  });

  it('opens the editor on edit', () => {
    const { actions, setup } = arrange(2);
    actions.edit(kit);
    expect(setup.openEditor).toHaveBeenCalledOnce();
  });

  it('finds the open preset', () => {
    const { actions } = arrange();
    expect(actions.open('p1')).toBe(kit);
  });

  it('finds no preset when none is open', () => {
    const { actions } = arrange();
    expect(actions.open(null)).toBeUndefined();
  });
});
