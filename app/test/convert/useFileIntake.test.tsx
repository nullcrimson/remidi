import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useFileIntake } from '../../src/convert/useFileIntake';
import { moduleLoader, type LoadMidiremap, type Midiremap } from '../../src/engine/midiremap';
import type { SavedMapping } from '../../src/presets/mappings';
import type { PresetContent } from '../../src/presets/presetFile';
import type { SavedMappings } from '../../src/presets/useSavedMappings';
import type { NoticeLine } from '../../src/ui/notice';

const PRESET = {
  name: 'kit.drumverter.json',
  text: JSON.stringify({ name: 'My kit', src: 'ggd_invasion', tgt: 'ezdrummer' }),
};

function intake(load: LoadMidiremap, listShown = true) {
  const add = vi.fn(<P extends { presets: PresetContent[] }>(plan: (now: SavedMapping[]) => P) => plan([]));
  const notify = vi.fn<(lines: NoticeLine[]) => void>();
  const { result } = renderHook(() =>
    useFileIntake({
      load,
      storeFiles: vi.fn(),
      src: null,
      tgt: null,
      saved: { add: add as SavedMappings['add'] },
      notify,
      focus: vi.fn(),
      listShown,
      via: 'picker',
    }),
  );
  return { onFiles: result.current, add, notify };
}

describe('useFileIntake', () => {
  it('imports a preset dropped while the module loads, once it has loaded', async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const { onFiles, add, notify } = intake(() => gate.then(moduleLoader()));
    onFiles([], [], [PRESET]);
    expect(notify).not.toHaveBeenCalled();
    release();
    await waitFor(() => expect(notify).toHaveBeenCalledWith([{ message: { id: 'import-done', args: { name: 'My kit' } } }]));
    expect(add.mock.results[0].value).toMatchObject({
      presets: [{ name: 'My kit', src: 'ggd_invasion', tgt: 'ezdrummer', edits: {}, srcEdits: {} }],
    });
  });

  it('says the converter failed to load when a preset is dropped and the module cannot load', async () => {
    const { onFiles, add, notify } = intake(() => Promise.reject<Midiremap>(new Error('wasm boom')));
    onFiles([], [], [PRESET]);
    await waitFor(() =>
      expect(notify).toHaveBeenCalledWith([
        { failed: 'kit.drumverter.json', error: { kind: 'wasmUnavailable', detail: 'wasm boom' } },
      ]),
    );
    expect(add).not.toHaveBeenCalled();
  });

  it('reports unreadable files in the same notice as the imported presets', async () => {
    const { onFiles, notify } = intake(moduleLoader());
    onFiles([], [], [PRESET], { mid: ['broken.mid'], presets: [] });
    await waitFor(() => expect(notify).toHaveBeenCalledOnce());
    expect(notify.mock.calls[0][0]).toHaveLength(2);
  });

  it('says what a drop brought, taken or not, where the file list is not on screen', () => {
    const { onFiles, notify } = intake(moduleLoader(), false);
    onFiles([{ name: 'a.mid', bytes: new Uint8Array([1]) }], ['song.gp5'], [], { mid: ['broken.mid'], presets: [] });
    expect(notify.mock.calls).toEqual([[[
      { message: { id: 'files-added', args: { names: 'a.mid' } } },
      { message: { id: 'files-unreadable', args: { names: 'broken.mid', count: 1 } } },
      { message: { id: 'files-skipped', args: { names: 'song.gp5' } } },
    ]]]);
  });

  it('says that a drop held no file', () => {
    const { onFiles, notify } = intake(moduleLoader());
    onFiles([], []);
    expect(notify.mock.calls).toEqual([[[{ message: { id: 'drop-empty' } }]]]);
  });

  it('leaves files and skipped names to the file list where it is on screen', () => {
    const { onFiles, notify } = intake(moduleLoader());
    onFiles([{ name: 'a.mid', bytes: new Uint8Array([1]) }], ['song.gp5']);
    expect(notify).not.toHaveBeenCalled();
  });

  it('takes the good files of a mixed drop although the statistics script throws', () => {
    window.umami = {
      track: () => {
        throw new Error('tracker');
      },
    };
    const storeFiles = vi.fn();
    const saved = { add: vi.fn() as SavedMappings['add'] };
    const setup = { load: moduleLoader(), storeFiles, src: null, tgt: null, saved, notify: vi.fn(), focus: vi.fn(), listShown: true, via: 'drop' } as const;
    const { result } = renderHook(() => useFileIntake(setup));
    const file = { name: 'a.mid', bytes: new Uint8Array([1]) };
    result.current([file], ['song.gp5']);
    delete window.umami;
    expect(storeFiles).toHaveBeenCalledWith([file], ['song.gp5']);
  });
});
