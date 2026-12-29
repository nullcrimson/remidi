import { describe, expect, it } from 'vitest';
import { convertedProps, lossProps } from '../../src/report/lossProps';
import type { PartSummary, Report } from '../../src/engine/midiremap';
import type { FileResult } from '../../src/setup/files';
import { engineId, enginePair, typed, type Loose } from '../typed';

const report = (fields: Loose<Report>): Report => typed<Report>(fields);

const empty = { unmappedSource: {}, fallbackUsed: {}, dropped: {}, untouched: 0, converted: 10, merged: 0, read: 10, lost: 0 };

describe('lossProps', () => {
  const lossy = report({ dropped: { 'china.1.hit': 4 }, fallbackUsed: { 'ride.1.bell': { standIn: 'ride.1.cup', note: 60, count: 1 } }, unmappedSource: { 51: { hits: 2, fate: 'removed' } }, untouched: 0, converted: 10, merged: 0, read: 16, lost: 6 });

  it('counts and lists the entries of each group of one file', () => {
    expect(lossProps([lossy])).toEqual({
      dropped: 1,
      approximated: 1,
      unrecognized: 1,
      unrecognizedNotes: '51',
      droppedDrums: 'china.1.hit',
      approximatedDrums: 'ride.1.bell>ride.1.cup',
      missed: 'under25',
      lost: 'under50',
    });
  });

  it('buckets the share of the hits read that the source missed and that the file lost', () => {
    const kept = report({ ...empty, unmappedSource: { 51: { hits: 10, fate: 'keptFree' } }, read: 20, lost: 0 });
    expect(lossProps([kept])).toMatchObject({ missed: 'over50', lost: 'none' });
  });

  it('lists the unrecognized notes of all files once each, lowest first', () => {
    const a = report({ ...empty, unmappedSource: { 51: { hits: 1, fate: 'removed' }, 7: { hits: 1, fate: 'removed' } } });
    const b = report({ ...empty, unmappedSource: { 7: { hits: 1, fate: 'removed' }, 100: { hits: 1, fate: 'removed' } } });
    expect(lossProps([a, b]).unrecognizedNotes).toBe('7,51,100');
  });

  it('lists the dropped drums most hit first', () => {
    const a = report({ ...empty, dropped: { 'china.1.hit': 1, 'crash.1.hit': 9 } });
    expect(lossProps([a]).droppedDrums).toBe('crash.1.hit,china.1.hit');
  });

  it('orders the dropped drums by their hits across all files', () => {
    const a = report({ ...empty, dropped: { 'crash.1.hit': 3, 'china.1.hit': 4 } });
    const b = report({ ...empty, dropped: { 'crash.1.hit': 3 } });
    expect(lossProps([a, b]).droppedDrums).toBe('crash.1.hit,china.1.hit');
  });

  it('counts a drum dropped in two files once', () => {
    expect(lossProps([lossy, lossy]).dropped).toBe(1);
  });

  it('counts a drum approximated by two different stand-ins twice', () => {
    const other = report({ ...empty, fallbackUsed: { 'ride.1.bell': { standIn: 'ride.1.bowtip', note: 60, count: 1 } } });
    expect(lossProps([lossy, other]).approximated).toBe(2);
  });

  it('counts a drum approximated by one stand-in once, whatever note it landed on', () => {
    const other = report({ ...empty, fallbackUsed: { 'ride.1.bell': { standIn: 'ride.1.cup', note: 61, count: 1 } } });
    expect(lossProps([lossy, other]).approximated).toBe(1);
  });

  it('counts nothing for a clean conversion', () => {
    expect(lossProps([report(empty)])).toEqual({
      dropped: 0,
      approximated: 0,
      unrecognized: 0,
      unrecognizedNotes: '',
      droppedDrums: '',
      approximatedDrums: '',
      missed: 'none',
      lost: 'none',
    });
  });
});

describe('convertedProps', () => {
  const SETUP = { channel: 'auto', missing: 'nearest', edited: false, preset: false, closer: '', via: 'picked' } as const;
  const offer = (hits: number, unknown: number) =>
    typed<PartSummary>({ part: { track: 1, channel: 1 }, trackName: null, hits, plays: { drums: [], unknown } });
  const file = (fields: Partial<Loose<Report>>, offers: PartSummary[] = []): FileResult => ({
    name: 'a.mid',
    input: { name: 'a.mid', bytes: new Uint8Array() },
    bytes: new Uint8Array(),
    report: report({ ...empty, ...fields }),
    damage: [],
    picked: [],
    offers,
  });
  const props = (files: FileResult[], closest: string[] | null = null) =>
    convertedProps(enginePair('ggd_invasion', 'ezdrummer'), files, 0, SETUP, closest && closest.map(engineId));

  it('measures the offered hits against every hit of the files, also those of tracks never offered', () => {
    expect(props([file({ read: 1, untouched: 9 }, [offer(1, 0)])]).aside).toBe('under25');
    expect(props([file({ read: 1, untouched: 1 }, [offer(1, 0)])]).aside).toBe('over50');
  });

  it('sums the hits of all files before it bands them', () => {
    expect(props([file({ read: 10, untouched: 10 }, [offer(10, 0)]), file({ read: 180 })]).aside).toBe('under10');
  });

  it.each([
    ['all', [offer(4, 0), offer(2, 0)]],
    ['some', [offer(4, 0), offer(2, 2)]],
    ['none', [offer(4, 4), offer(2, 2)]],
  ] as const)('says the source knows %s of the offered hits', (known, offers) => {
    expect(props([file({ read: 10, untouched: 6 }, [...offers])]).asideKnown).toBe(known);
  });

  it('says nothing of hits left aside without an offer', () => {
    expect(props([file({ untouched: 5 })])).not.toHaveProperty('aside');
    expect(props([file({ untouched: 5 })])).not.toHaveProperty('asideKnown');
  });

  const missing = (hits: number, of: number) => file({ unmappedSource: { 51: { hits, fate: 'removed' } }, read: of, lost: hits });

  it('names the closest engines from a tenth of the hits missed', () => {
    expect(props([missing(10, 100)], ['bfd_player', 'ezdrummer']).closest).toBe('bfd_player,ezdrummer');
    expect(props([missing(9, 100)], ['bfd_player'])).not.toHaveProperty('closest');
  });

  it('tells too few hits to compare from an advice that never came', () => {
    expect(props([missing(5, 10)], []).closest).toBe('');
    expect(props([missing(5, 10)], null)).not.toHaveProperty('closest');
  });
});
