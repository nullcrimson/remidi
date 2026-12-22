import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { builtEntry } from '../../src/browser/build';
import { readStored, writeStored } from '../../src/browser/storage';
import { NO_UPDATES, type UpdateCheck } from '../../src/browser/update';
import { closeTipAsk, noteDownload, useTipAsked } from '../../src/tip/tipNote';
import { fakeUmami } from '../umami';

const THIRD = JSON.stringify({ downloads: 2, shownAt: null, tippedAt: null });
const OUTDATED: UpdateCheck = { ...NO_UPDATES, outdated: () => ({ latest: builtEntry('/assets/index-newer.js'), failed: false, age: 'hour' }) };

describe('noteDownload', () => {
  const umami = fakeUmami();

  beforeEach(() => {
    localStorage.clear();
    act(() => closeTipAsk());
    writeStored('tip', THIRD);
  });

  it('asks on the third download while nothing holds the ask', () => {
    const asked = renderHook(() => useTipAsked());
    act(() => noteDownload('converted', NO_UPDATES));
    expect(asked.result.current).not.toBeNull();
    expect(umami).toHaveBeenCalledWith('tip-asked', { site: 'converter', after: 'converted' });
  });

  it('neither asks nor counts the download while the update notice holds the slot', () => {
    const asked = renderHook(() => useTipAsked());
    act(() => noteDownload('rack', OUTDATED));
    expect(asked.result.current).toBeNull();
    expect(umami).not.toHaveBeenCalled();
    expect(readStored('tip')).toBe(THIRD);
  });
});
