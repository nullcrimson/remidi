import { beforeEach, describe, expect, it, vi } from 'vitest';
import { meet } from '../../../src/stats/trouble';
import { EMPTY_SESSION, loadSession, saveSession, type Session } from '../../../src/convert/selection/session';
import { typed } from '../../typed';

const SESSION_KEY = 'midiremap:session';
const MISSING_KEY = 'midiremap:missing';

const FULL = typed<Session>({
  src: 'ggd_invasion',
  tgt: 'ezdrummer',
  oct: 'c2',
  channel: '10',
  missing: 'drop',
  unrecognized: 'keep',
  presetId: 'p1',
  edits: { 'kick.main': 35 },
  srcEdits: { 24: 'snare1.hit', 60: null },
});

vi.mock('../../../src/stats/trouble', () => ({ meet: vi.fn() }));

describe('session', () => {
  beforeEach(() => localStorage.clear());

  it('starts empty', () => {
    expect(loadSession()).toEqual(EMPTY_SESSION);
    expect(EMPTY_SESSION).toEqual({
      src: null,
      tgt: null,
      oct: 'c1',
      channel: 'auto',
      missing: 'nearest',
      unrecognized: 'remove',
      presetId: null,
      edits: {},
      srcEdits: {},
    });
  });

  it('falls back field by field when a value is damaged', () => {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ ...FULL, version: 1, oct: 'c9', channel: '42', missing: 'x', unrecognized: 'y', presetId: 3, edits: { 'kick.main': 500 } }),
    );
    expect(loadSession()).toEqual({ ...FULL, oct: 'c1', channel: 'auto', missing: 'nearest', unrecognized: 'remove', presetId: null, edits: {} });
  });

  it('reads a stored octave naming of c1 as c1', () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ ...FULL, version: 1, oct: 'c1' }));
    expect(loadSession().oct).toBe('c1');
  });

  it('reads a stored missing-drums setting of nearest as nearest', () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ ...FULL, version: 1, missing: 'nearest' }));
    expect(loadSession().missing).toBe('nearest');
  });

  it('removes unrecognized notes for a session saved before the setting existed', () => {
    const { unrecognized: _, ...before } = FULL;
    localStorage.setItem(SESSION_KEY, JSON.stringify({ ...before, version: 1 }));
    expect(loadSession().unrecognized).toBe('remove');
  });

  it('ignores an unreadable session', () => {
    localStorage.setItem(SESSION_KEY, '{');
    expect(loadSession()).toEqual(EMPTY_SESSION);
  });

  it('ignores a future session', () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ ...FULL, version: 2 }));
    expect(loadSession()).toEqual(EMPTY_SESSION);
  });

  it('reads an engine stored as the empty string as not chosen', () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ ...FULL, version: 1, src: '', tgt: 'ezdrummer' }));
    expect(loadSession()).toEqual({ ...FULL, src: null });
  });

  it('stores an engine not chosen as the empty string, as earlier versions did', () => {
    saveSession({ ...FULL, src: null, tgt: null });
    expect(JSON.parse(localStorage.getItem(SESSION_KEY)!)).toMatchObject({ src: '', tgt: '' });
  });

  it('picks up the old missing-drums choice', () => {
    localStorage.setItem(MISSING_KEY, 'drop');
    expect(loadSession().missing).toBe('drop');
  });

  it('retires the old missing-drums key on save', () => {
    localStorage.setItem(MISSING_KEY, 'drop');
    saveSession(EMPTY_SESSION);
    expect(localStorage.getItem(MISSING_KEY)).toBeNull();
  });

  describe('counts trouble', () => {
    const KEY = 'midiremap:session';
    const met = (stored: string | null) => {
      vi.mocked(meet).mockClear();
      if (stored !== null) localStorage.setItem(KEY, stored);
      loadSession();
      return vi.mocked(meet).mock.calls.flat();
    };

    it.each([
      ['text that is not JSON', '{'],
      ['an empty entry', ''],
      ['another version', '{"version":9}'],
      ['a source edit that cannot be read', '{"version":1,"edits":{},"srcEdits":{"36":"kick.main","250":"snare1.hit"}}'],
      ['a target edit that cannot be read', '{"version":1,"edits":{"kick.main":"C1"}}'],
    ])('for %s', (_, stored) => {
      expect(new Set(met(stored))).toEqual(new Set(['session-unreadable']));
    });

    it('for a browser that refuses to read', () => {
      const get = vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
        throw new DOMException('blocked', 'SecurityError');
      });
      expect(met(null)).toEqual(['session-unreadable']);
      get.mockRestore();
    });

    it('for none of: no session, one without the later fields', () => {
      expect(met(null)).toEqual([]);
      expect(met('{"version":1,"src":"a","tgt":"b"}')).toEqual([]);
    });
  });
});
