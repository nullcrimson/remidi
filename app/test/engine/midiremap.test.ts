import { beforeAll, describe, expect, it, vi } from 'vitest';
import { WasmCallError } from '../../src/engine/errors';
import { moduleLoader, type Midiremap, type Overrides } from '../../src/engine/midiremap';
import * as stub from '../stubs/wasm';
import { pairSetup, presetName, typed } from '../typed';

describe('midiremap wrapper', () => {
  let core: Midiremap;

  beforeAll(async () => {
    core = await moduleLoader()();
  });

  it('hands every choice to the place the module takes it at', () => {
    const overrides = typed<Overrides>({ edits: { 'kick.main': 35 }, srcEdits: { 60: 'china.1.hit' } });
    const setup = pairSetup('ggd_invasion', 'ezdrummer', { overrides, missing: 'drop', unrecognized: 'keep' });
    const file = new Uint8Array([0]);
    const handed = (door: object) => vi.mocked(door as () => void).mock.lastCall;
    core.plan(setup.pair, overrides, 'drop');
    expect(handed(stub.plan)).toEqual(['ggd_invasion', 'ezdrummer', overrides, 'drop']);
    core.remap(file, setup, { scope: '10' });
    expect(handed(stub.remap)).toEqual([file, 'ggd_invasion', 'ezdrummer', overrides, { scope: '10' }, 'drop', 'keep']);
    core.autoQuestion(file, { ...setup.pair, overrides, missing: 'drop', unrecognized: 'keep' });
    expect(handed(stub.auto_question)).toEqual([file, 'ggd_invasion', 'ezdrummer', overrides, 'drop', 'keep']);
    core.remapRack(setup, presetName('Kit'));
    expect(handed(stub.remap_rack)).toEqual(['ggd_invasion', 'ezdrummer', overrides, 'drop', 'keep', 'Kit']);
  });

  it('turns a thrown module error into an Error with its kind and id', () => {
    let err: unknown;
    try {
      core.engineDrums('nope');
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(WasmCallError);
    expect(err).toBeInstanceOf(Error);
    expect((err as WasmCallError).error).toEqual({ kind: 'unknownEngine', role: 'target', id: 'nope' });
  });
});

describe('moduleLoader', () => {
  it('says once that the module could not start, however many readers wait for it', async () => {
    vi.mocked(stub.default).mockRejectedValueOnce(new Error('no wasm'));
    const failed = vi.fn();
    const load = moduleLoader(failed);
    const [first, second] = [load(), load()];
    await expect(first).rejects.toThrow('no wasm');
    await expect(second).rejects.toThrow('no wasm');
    expect(failed).toHaveBeenCalledTimes(1);
  });

  it('loads again for the next reader after a load that failed, and only then', async () => {
    vi.mocked(stub.default).mockRejectedValueOnce(new Error('no wasm'));
    const load = moduleLoader();
    await expect(load()).rejects.toThrow('no wasm');
    const core = await load();
    expect(core.engines()).not.toHaveLength(0);
    expect(await load()).toBe(core);
    expect(stub.default).toHaveBeenCalledTimes(2);
  });
});
