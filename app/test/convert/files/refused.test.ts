import { describe, expect, it, vi } from 'vitest';
import { countRefused } from '../../../src/convert/files/refused';

describe('countRefused', () => {
  const sent: unknown[] = [];
  const count = (skipped: string[], unreadable = 0) => {
    sent.length = 0;
    vi.stubGlobal('window', { umami: { track: (_: string, props: unknown) => sent.push(props) } });
    vi.stubGlobal('document', { readyState: 'complete' });
    countRefused(skipped, unreadable);
    vi.unstubAllGlobals();
    return sent;
  };

  it.each([
    ['guitar-pro', 'Song.GP5'],
    ['guitar-pro', 'song.gpx'],
    ['archive', 'pack.zip'],
    ['audio', 'loop.wav'],
    ['daw-project', 'song.als'],
    ['no-extension', 'groove'],
    ['other', 'notes.pdf'],
  ])('names %s for %s', (kind, name) => {
    expect(count([name])).toEqual([{ kind, files: 'one' }]);
  });

  it('counts each kind once, in bands', () => {
    const songs = Array.from({ length: 21 }, (_, i) => `${i}.gp5`);
    expect(count([...songs, 'a.wav', 'b.wav'], 1)).toEqual([
      { kind: 'guitar-pro', files: 'many' },
      { kind: 'audio', files: 'few' },
      { kind: 'unreadable', files: 'one' },
    ]);
  });

  it('counts nothing when everything was taken', () => {
    expect(count([])).toEqual([]);
  });
});
