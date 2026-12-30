import { beforeEach, describe, expect, it, vi } from 'vitest';
import { meet } from '../../../src/stats/trouble';
import { EMPTY_SESSION, loadSession, saveSession, tabHasSession, type Session } from '../../../src/convert/selection/session';
import { readStored } from '../../../src/browser/storage';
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
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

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

  it('keeps the edits it can read beside one it cannot', () => {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ ...FULL, version: 1, edits: { 'kick.main': 35, 'snare1.hit': 128 }, srcEdits: { 24: 'snare1.hit', 25: 7 } }),
    );
    expect(loadSession()).toMatchObject({ edits: { 'kick.main': 35 }, srcEdits: { 24: 'snare1.hit' } });
    expect(Object.keys({ ...loadSession().edits, ...loadSession().srcEdits })).toEqual(['24', 'kick.main']);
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

  describe('that this version cannot read whole', () => {
    const aside = () => (JSON.parse(readStored('quarantine') ?? '[]') as { raw: unknown }[]).map((entry) => entry.raw);
    const UNREADABLE = [
      ['text that is not JSON', '{'],
      ['a later version', JSON.stringify({ ...FULL, version: 2 })],
      ['a target edit that cannot be read', JSON.stringify({ ...FULL, version: 1, edits: { 'kick.main': 35, 'snare1.hit': 128 } })],
      ['a source edit that cannot be read', JSON.stringify({ ...FULL, version: 1, srcEdits: { 24: 'snare1.hit', 250: 'kick.main' } })],
      ['edits that are no record', JSON.stringify({ ...FULL, version: 1, edits: null })],
    ];

    it.each(UNREADABLE)('is set aside as it was before it is written over: %s', (_, stored) => {
      localStorage.setItem(SESSION_KEY, stored);
      saveSession(loadSession());
      saveSession(FULL);
      expect(aside()).toEqual([stored]);
      expect(loadSession()).toEqual(FULL);
    });

    it('is not written over when it cannot be set aside', () => {
      const [, stored] = UNREADABLE[1];
      localStorage.setItem(SESSION_KEY, stored);
      const write = localStorage.setItem.bind(localStorage);
      const set = vi.spyOn(localStorage, 'setItem').mockImplementation((name, value) => {
        if (name === 'midiremap:quarantine') throw new DOMException('full', 'QuotaExceededError');
        write(name, value);
      });
      saveSession(FULL);
      set.mockRestore();
      expect(localStorage.getItem(SESSION_KEY)).toBe(stored);
    });

    it('is told from one that can be read, of which nothing is set aside', () => {
      saveSession(FULL);
      saveSession(EMPTY_SESSION);
      expect(aside()).toEqual([]);
    });
  });

  describe('of a tab', () => {
    const OTHER = typed<Session>({ ...FULL, src: 'ezdrummer', tgt: 'general_midi', edits: {}, srcEdits: {} });
    /** What another tab, which shares only the storage that stays, writes. */
    const anotherTabSaves = (session: Session) => {
      const mine = sessionStorage.getItem(SESSION_KEY)!;
      saveSession(session);
      sessionStorage.setItem(SESSION_KEY, mine);
    };

    it('comes back though another tab saved its own later', () => {
      saveSession(FULL);
      anotherTabSaves(OTHER);
      expect(loadSession()).toEqual(FULL);
      expect(tabHasSession()).toBe(true);
    });

    it('starts as the one saved last by any tab', () => {
      saveSession(FULL);
      anotherTabSaves(OTHER);
      sessionStorage.clear();
      expect(tabHasSession()).toBe(false);
      expect(loadSession()).toEqual(OTHER);
    });

    it('gives way to the shared one when the browser keeps nothing more for the tab', () => {
      saveSession(OTHER);
      const set = vi.spyOn(sessionStorage, 'setItem').mockImplementation(() => {
        throw new DOMException('full', 'QuotaExceededError');
      });
      saveSession(FULL);
      set.mockRestore();
      expect(loadSession()).toEqual(FULL);
    });

    it('is kept for a reload though the browser refuses the shared one', () => {
      const shared = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
        throw new DOMException('full', 'QuotaExceededError');
      });
      saveSession(FULL);
      shared.mockRestore();
      expect(loadSession()).toEqual(FULL);
    });
  });

  describe('counts trouble', () => {
    const KEY = 'midiremap:session';
    const met = (stored: string | null) => {
      vi.mocked(meet).mockClear();
      sessionStorage.clear();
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
