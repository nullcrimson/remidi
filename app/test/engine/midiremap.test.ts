import { beforeAll, describe, expect, it, vi } from 'vitest';
import { WasmCallError } from '../../src/engine/errors';
import { moduleLoader, type Midiremap, type Overrides } from '../../src/engine/midiremap';
import * as stub from '../stubs/wasm';
import { enginePair, pairSetup, typed } from '../typed';
import { REMAP_BYTES } from '../stubs/wasm';

const NO_EDITS: Overrides = { edits: {}, srcEdits: {} };

describe('midiremap wrapper', () => {
  let core: Midiremap;

  beforeAll(async () => {
    core = await moduleLoader()();
  });

  it('lists engines with their full names', () => {
    const named = Object.fromEntries(core.engines().map((e) => [e.id, [e.name, e.fullName]]));
    expect(named).toEqual({
      ezdrummer: ['EZdrummer', 'Toontrack EZdrummer 3'],
      ggd_invasion: ['GGD Invasion', 'GetGood Drums Invasion'],
    });
  });

  it('returns plan rows as the module gives them', () => {
    const rows = core.plan(enginePair('ggd_invasion', 'ezdrummer'), NO_EDITS, 'nearest');
    const kick = rows.find((r) => r.canon === 'kick.main')!;
    expect(kick.srcNotes).toEqual([24]);
    expect(kick.outcome).toEqual({ status: 'direct', note: 36 });
    expect(kick.defaultTgtNote).toBe(36);
    expect(rows.find((r) => r.canon === 'china.1.hit')!.outcome.status).toBe('dropped');
  });

  it('passes overrides to the module as an object', () => {
    const ov = typed<Overrides>({ edits: { 'kick.main': 35 }, srcEdits: {} });
    core.plan(enginePair('ggd_invasion', 'ezdrummer'), ov, 'nearest');
    expect(vi.mocked(stub.plan).mock.lastCall?.[2]).toEqual(ov);
  });

  it('returns the plan the module made for the overrides', () => {
    const ov = typed<Overrides>({ edits: { 'kick.main': 35 }, srcEdits: {} });
    const rows = core.plan(enginePair('ggd_invasion', 'ezdrummer'), ov, 'nearest');
    expect(rows.find((r) => r.canon === 'kick.main')!.outcome).toEqual({ status: 'direct', note: 35 });
  });

  it('applies a source override that rescues a note in the plan', () => {
    const rows = core.plan(enginePair('ggd_invasion', 'ezdrummer'), typed<Overrides>({
      edits: {},
      srcEdits: { 60: 'china.1.hit' },
    }), 'nearest');
    expect(rows.find((r) => r.canon === 'china.1.hit')!.srcNotes[0]).toBe(60);
  });

  it('passes remap bytes and the report through', () => {
    const conversion = core.remap(new Uint8Array([0]), pairSetup('ggd_invasion', 'ezdrummer'), { scope: 'auto' });
    if (conversion.kind !== 'done') throw new Error('asked');
    const out = conversion;
    expect(out.bytes).toBe(REMAP_BYTES);
    expect(out.report.dropped).toEqual({ 'china.1.hit': 1 });
    expect(out.report.fallbackUsed).toEqual({ 'hat.open3': { standIn: 'hat.open1', note: 46, count: 2 } });
    expect(out.report.unmappedSource).toEqual({});
    expect(out.report.untouched).toBe(5);
    expect(out.report.converted).toBe(40);
  });

  it('passes the missing-drums choice to plan', () => {
    core.plan(enginePair('ggd_invasion', 'ezdrummer'), NO_EDITS, 'drop');
    expect(vi.mocked(stub.plan).mock.lastCall?.[3]).toBe('drop');
  });

  it('returns the plan the module made for the missing-drums choice', () => {
    const rows = core.plan(enginePair('ggd_invasion', 'ezdrummer'), NO_EDITS, 'drop');
    expect(rows.find((r) => r.canon === 'china.1.hit')!.outcome).toEqual({ status: 'dropped', otherDrum: true });
    expect(rows.find((r) => r.canon === 'kick.main')!.outcome.status).toBe('direct');
  });

  it('passes the missing-drums choice drop to the converter', () => {
    core.remap(new Uint8Array([0]), pairSetup('ggd_invasion', 'ezdrummer', { missing: 'drop' }), { scope: 'auto' });
    expect(vi.mocked(stub.remap).mock.lastCall?.[5]).toBe('drop');
  });

  it('passes the selection to the converter', () => {
    core.remap(new Uint8Array([0]), pairSetup('ggd_invasion', 'ezdrummer'), { scope: '10' });
    expect(vi.mocked(stub.remap).mock.lastCall?.[4]).toEqual({ scope: '10' });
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
