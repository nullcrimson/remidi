import { afterEach, describe, expect, it, vi } from 'vitest';
import { onStoredChange, readStored, storedName, takeStored, writeStored } from '../../src/core/storage';

describe('the session area', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });

  it('keeps a value for this tab only, under its stored name', () => {
    writeStored('update', 'left', 'session');
    expect(sessionStorage.getItem('midiremap:update')).toBe('left');
    expect(readStored('update')).toBeNull();
  });

  it('gives a taken value once', () => {
    writeStored('update', 'left', 'session');
    expect(takeStored('update', 'session')).toBe('left');
    expect(takeStored('update', 'session')).toBeNull();
  });

  it('keeps nothing and gives nothing when the storage is blocked', () => {
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    vi.stubGlobal('sessionStorage', { getItem: blocked, setItem: blocked, removeItem: blocked });
    expect(writeStored('update', 'left', 'session')).toBe(false);
    expect(takeStored('update', 'session')).toBeNull();
  });
});

describe('onStoredChange', () => {
  const fire = (key: string | null) => window.dispatchEvent(new StorageEvent('storage', { key }));

  it('calls back when its own key changes', () => {
    const changed = vi.fn();
    const stop = onStoredChange('mappings', changed);
    fire(storedName('mappings'));
    stop();
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it('calls back when the storage is cleared', () => {
    const changed = vi.fn();
    const stop = onStoredChange('mappings', changed);
    fire(null);
    stop();
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it('ignores another key', () => {
    const changed = vi.fn();
    const stop = onStoredChange('mappings', changed);
    fire(storedName('tip'));
    stop();
    expect(changed).not.toHaveBeenCalled();
  });

  it('stops calling back once stopped', () => {
    const changed = vi.fn();
    onStoredChange('mappings', changed)();
    fire(storedName('mappings'));
    expect(changed).not.toHaveBeenCalled();
  });
});
