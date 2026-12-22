import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useRemapper } from '../../src/convert/useRemapper';
import { actionsOf } from './actions';
import { RUNTIME } from '../runtime';
import type { Report } from '../../src/engine/midiremap';
import { loadSession } from '../../src/convert/selection/session';
import * as stub from '../stubs/wasm';
import { engineId, typed } from '../typed';
import { storedName } from '../../src/browser/storage';

const MISSING_KEY = storedName('missing');

const REPORT = typed<Report>({ unmappedSource: {}, fallbackUsed: {}, dropped: {}, untouched: 0, converted: 1, merged: 0, read: 1, lost: 0 });

async function ready() {
  const hook = renderHook(() => useRemapper(RUNTIME));
  await waitFor(() => expect(hook.result.current.catalog.status).toBe('ready'));
  act(() => hook.result.current.chooseSrc(engineId('ggd_invasion')));
  act(() => hook.result.current.chooseTgt(engineId('ezdrummer')));
  act(() => hook.result.current.addFiles([{ bytes: new Uint8Array([9]), name: 'groove.mid' }]));
  return hook.result;
}

describe('useRemapper missing drums', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(stub.plan).mockReturnValue([]);
    vi.mocked(stub.remap).mockReturnValue({ kind: 'done', picked: [], offers: [], bytes: new Uint8Array([1]), report: REPORT, damage: [] });
  });

  it('starts on nearest and plans with it', async () => {
    const result = await ready();
    expect(result.current.missing).toBe('nearest');
    expect(vi.mocked(stub.plan).mock.lastCall?.[3]).toBe('nearest');
  });

  it('starts on the choice remembered in the browser', async () => {
    localStorage.setItem(MISSING_KEY, 'drop');
    const result = await ready();
    expect(result.current.missing).toBe('drop');
    expect(vi.mocked(stub.plan).mock.lastCall?.[3]).toBe('drop');
  });

  it('remembers a change', async () => {
    const result = await ready();
    act(() => result.current.setMissing('drop'));
    expect(result.current.missing).toBe('drop');
    expect(loadSession().missing).toBe('drop');
  });

  it('re-plans after a change', async () => {
    const result = await ready();
    act(() => result.current.setMissing('drop'));
    expect(vi.mocked(stub.plan).mock.lastCall?.[3]).toBe('drop');
  });

  it('clears a finished conversion after a change', async () => {
    const result = await ready();
    await act(() => actionsOf(result.current).convert());
    expect(result.current.conversion.conv.kind).toBe('done');

    act(() => result.current.setMissing('drop'));
    expect(result.current.conversion.conv.kind).toBe('idle');
  });

  it('converts with the changed choice', async () => {
    const result = await ready();
    await act(() => actionsOf(result.current).convert());
    expect(vi.mocked(stub.remap).mock.lastCall?.[5]).toBe('nearest');

    act(() => result.current.setMissing('drop'));
    await act(() => actionsOf(result.current).convert());
    expect(vi.mocked(stub.remap).mock.lastCall?.[5]).toBe('drop');
  });

  it('drops missing drums and converts again in one step', async () => {
    const result = await ready();
    await act(() => actionsOf(result.current).convert());
    expect(result.current.conversion.conv.kind).toBe('done');

    await act(() => actionsOf(result.current).dropMissingAndConvert());
    expect(result.current.missing).toBe('drop');
    expect(vi.mocked(stub.remap).mock.lastCall?.[5]).toBe('drop');
    expect(result.current.conversion.conv.kind).toBe('done');
  });
});
