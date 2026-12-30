import { beforeEach, describe, expect, it, vi } from 'vitest';
import { quarantine } from '../../src/browser/quarantine';
import { readStored, storedName } from '../../src/browser/storage';

describe('quarantine', () => {
  beforeEach(() => localStorage.clear());

  const stored = () => JSON.parse(readStored('quarantine')!);

  it('keeps text it cannot parse as one entry before the new one', () => {
    localStorage.setItem(storedName('quarantine'), 'not json{');
    quarantine(['new']);
    expect(stored()).toEqual([
      { at: expect.any(Number), raw: 'not json{' },
      { at: expect.any(Number), raw: 'new' },
    ]);
  });

  it('keeps valid JSON that is not a list as one entry before the new one', () => {
    localStorage.setItem(storedName('quarantine'), '{"old":1}');
    quarantine(['new']);
    expect(stored()).toEqual([
      { at: expect.any(Number), raw: '{"old":1}' },
      { at: expect.any(Number), raw: 'new' },
    ]);
  });

  it('adds to a stored list', () => {
    localStorage.setItem(storedName('quarantine'), JSON.stringify([{ at: 1, raw: 'old' }]));
    quarantine(['new']);
    expect(stored()).toEqual([{ at: 1, raw: 'old' }, { at: expect.any(Number), raw: 'new' }]);
  });

  it('keeps an entry once however often it is set aside, with the time of the first', () => {
    localStorage.setItem(storedName('quarantine'), JSON.stringify([{ at: 1, raw: { id: 'broken' } }]));
    const saved = quarantine([{ id: 'broken' }]);
    expect(saved).toBe(true);
    expect(stored()).toEqual([{ at: 1, raw: { id: 'broken' } }]);
  });

  it('keeps each of two like entries that were broken together', () => {
    quarantine(['twin', 'twin']);
    quarantine(['twin', 'twin']);
    expect(stored().map((entry: { raw: unknown }) => entry.raw)).toEqual(['twin', 'twin']);
  });

  it('leaves the stored list as it is when the browser refuses to read it', () => {
    localStorage.setItem(storedName('quarantine'), JSON.stringify([{ at: 1, raw: 'old' }]));
    const get = vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    quarantine(['new']);
    get.mockRestore();
    expect(stored()).toEqual([{ at: 1, raw: 'old' }]);
  });

  it('reports the entries unsaved when the browser refuses to read the stored list', () => {
    const get = vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const saved = quarantine(['new']);
    get.mockRestore();
    expect(saved).toBe(false);
  });
});
