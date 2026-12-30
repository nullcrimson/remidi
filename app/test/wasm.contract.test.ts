import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Conversion, MissingDrums, Overrides, PresetName, Selection, Unrecognized } from '../src/engine/midiremap';
import naming from '../src/wasm/note_naming.json';
import { PRESET_FIXTURE } from './presetFixture';
import * as stub from './stubs/wasm';
import { canon, presetName, typed } from './typed';

type Wasm = typeof import('../src/wasm/midiremap_wasm.js');

const binary = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'wasm', 'midiremap_wasm_bg.wasm');

const MIDI = new Uint8Array([
  0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0, 0x60,
  0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, 0x14,
  0x00, 0x99, 0x18, 0x64, 0x30, 0x89, 0x18, 0x00,
  0x00, 0x99, 0x1a, 0x64, 0x30, 0x89, 0x1a, 0x00,
  0x00, 0xff, 0x2f, 0x00,
]);

const CHINA_MIDI = new Uint8Array([
  0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0, 0x60,
  0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, 0x0c,
  0x00, 0x99, 0x41, 0x64, 0x30, 0x89, 0x41, 0x00,
  0x00, 0xff, 0x2f, 0x00,
]);

const UNKNOWN_MIDI = new Uint8Array([
  0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0, 0x60,
  0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, 0x0c,
  0x00, 0x99, 0x63, 0x64, 0x30, 0x89, 0x63, 0x00,
  0x00, 0xff, 0x2f, 0x00,
]);

const drumFile = (keys: number[]) => new Uint8Array([
  0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0, 0x60,
  0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, keys.length * 8 + 4,
  ...keys.flatMap((key) => [0x00, 0x99, key, 0x64, 0x30, 0x89, key, 0x00]),
  0x00, 0xff, 0x2f, 0x00,
]);

const times = (n: number, keys: number[]) => Array.from({ length: n }, () => keys).flat();

let real: Wasm;

beforeAll(async () => {
  if (!existsSync(binary)) throw new Error('The built WASM module is missing; run npm run build:wasm');
  real = await import('../src/wasm/midiremap_wasm.js');
  real.initSync({ module: readFileSync(binary) });
});

function thrown(f: () => unknown): unknown {
  try {
    f();
  } catch (err) {
    return err;
  }
  throw new Error('expected a throw');
}

const keys = (o: object) => Object.keys(o).sort();
const kind = (f: () => unknown) => (thrown(f) as { kind: string }).kind;
const first = <T extends object>(xs: T[]) => keys(xs[0]);

const auto = (bytes: Uint8Array) => ({ bytes, selection: { scope: 'auto' as const } });

function done(conversion: Conversion): Extract<Conversion, { kind: 'done' }> {
  if (conversion.kind !== 'done') throw new Error('the conversion asked which parts are drums');
  return conversion;
}

const NO_EDITS: Overrides = { edits: {}, srcEdits: {} };
type Calls = Pick<Wasm, 'plan' | 'remap' | 'remap_rack'>;
interface Given {
  overrides?: Overrides;
  missing?: MissingDrums;
  unrecognized?: Unrecognized;
}

const planOf = (m: Calls, { overrides = NO_EDITS, missing = 'nearest' }: Given = {}) => m.plan('ggd_invasion', 'ezdrummer', overrides, missing);
const remapOf = (m: Calls, mid: Uint8Array, { overrides = NO_EDITS, missing = 'nearest', unrecognized = 'remove' }: Given = {}, selection: Selection = { scope: 'auto' }) =>
  m.remap(mid, 'ggd_invasion', 'ezdrummer', overrides, selection, missing, unrecognized);
const rackOf = (m: Calls, src: string, tgt: string, { overrides = NO_EDITS, missing = 'nearest', unrecognized = 'remove' }: Given = {}, name?: PresetName) =>
  m.remap_rack(src, tgt, overrides, missing, unrecognized, name);

describe('real WASM module', () => {
  it('lists the engines', () => {
    const engines = real.engine_catalog();
    expect(engines.length).toBeGreaterThan(50);
  });

  it('gives an engine its id, name and full name', () => {
    const engines = real.engine_catalog();
    const ezd = engines.find((e) => e.id === 'ezdrummer')!;
    expect(ezd).toEqual({ id: 'ezdrummer', name: 'EZdrummer 3', fullName: 'Toontrack EZdrummer 3' });
  });

  it('plans a pair with camelCase rows', () => {
    const rows = planOf(real, { missing: 'drop' });
    const kick = rows.find((r) => r.canon === 'kick.main')!;
    expect(keys(kick)).toEqual(['canon', 'defaultTgtNote', 'family', 'label', 'outcome', 'srcNotes']);
    expect(kick.outcome).toEqual({ status: 'direct', note: 36 });
  });

  it('plans null for no note', () => {
    const rows = planOf(real, { missing: 'drop' });
    const china = rows.find((r) => r.canon === 'china.1.hit')!;
    expect(china.outcome).toEqual({ status: 'dropped', otherDrum: true });
    expect(china.defaultTgtNote).toBeNull();
  });

  it('plans the stand-in of a swapped drum', () => {
    const rows = planOf(real);
    const china = rows.find((r) => r.canon === 'china.1.hit')!;
    expect(china.outcome).toEqual({ status: 'fallback', standIn: 'crash.1.hit', note: 49, otherDrum: true });
  });

  it('plans the three statuses', () => {
    const rows = planOf(real, { missing: 'drop' });
    expect(new Set(rows.map((r) => r.outcome.status))).toEqual(new Set(['direct', 'fallback', 'dropped']));
  });

  const overridden = () => planOf(real, { overrides: typed<Overrides>({
    edits: { 'kick.main': 35 },
    srcEdits: { 127: 'china.1.hit' },
  }) });

  it('applies target overrides passed as an object', () => {
    const rows = overridden();
    const kick = rows.find((r) => r.canon === 'kick.main')!;
    expect(kick.outcome).toEqual({ status: 'direct', note: 35 });
    expect(kick.defaultTgtNote).toBe(36);
  });

  it('applies source overrides passed as an object', () => {
    const rows = overridden();
    expect(rows.find((r) => r.canon === 'china.1.hit')!.srcNotes[0]).toBe(127);
  });

  it('converts a file into MIDI bytes', () => {
    const out = done(remapOf(real, MIDI));
    expect(out.bytes).toBeInstanceOf(Uint8Array);
    expect(Array.from(out.bytes.slice(0, 4))).toEqual([0x4d, 0x54, 0x68, 0x64]);
  });

  it('reports a conversion with a camelCase report', () => {
    const out = done(remapOf(real, MIDI));
    expect(keys(out.report)).toEqual(['converted', 'dropped', 'fallbackUsed', 'lost', 'merged', 'read', 'unmappedSource', 'untouched']);
    expect(out.report.converted).toBe(2);
    expect([out.report.read, out.report.lost]).toEqual([2, 0]);
  });

  it('keeps a note the source layout does not recognize when told to', () => {
    const out = done(remapOf(real, UNKNOWN_MIDI, { unrecognized: 'keep' }));
    expect(Array.from(out.bytes)).toEqual(Array.from(UNKNOWN_MIDI));
  });

  it('removes a note the source layout does not recognize by default', () => {
    const out = done(remapOf(real, UNKNOWN_MIDI));
    expect(Array.from(out.bytes)).not.toEqual(Array.from(UNKNOWN_MIDI));
  });

  it('reports a kept note as unrecognized', () => {
    const out = done(remapOf(real, UNKNOWN_MIDI, { unrecognized: 'keep' }));
    expect(out.report.unmappedSource).toEqual({ 99: { hits: 1, fate: { keptOnto: 'crash.4.mute' } } });
  });

  it('reports the stand-in a swapped drum played on', () => {
    const out = done(remapOf(real, CHINA_MIDI));
    expect(out.report.fallbackUsed).toEqual({ 'china.1.hit': { standIn: 'crash.1.hit', note: 49, count: 1 } });
  });

  it('reads the shared preset fixture', () => {
    expect(real.parse_preset_file(PRESET_FIXTURE)).toEqual({
      name: 'My kit',
      src: 'ggd_invasion',
      tgt: 'ezdrummer',
      edits: { 'kick.main': 35, 'china.1.hit': 52 },
      srcEdits: { 24: 'snare1.hit', 60: null },
      skipped: [],
    });
  });

  it('advises on the hits of the files, naming the pair it is for', () => {
    const advised = real.source_advice([auto(drumFile(times(6, [24, 26]))), auto(drumFile(times(6, [65])))], 'general_midi', 'hertz');
    expect([advised.source, advised.target]).toEqual(['general_midi', 'hertz']);
    const { advice } = advised;
    if (advice.kind !== 'suggest') throw new Error(`advised ${advice.kind}`);
    expect(keys(advice)).toEqual(['ask', 'engine', 'hits', 'kind', 'missing', 'recognized']);
    expect([advice.hits, advice.recognized]).toEqual([18, 18]);
    expect(advice.missing).toBeGreaterThan(0);
  });

  it('advises on the hits the selection of each file takes', () => {
    const selections: Selection[] = [{ scope: 'auto' }, { scope: '1' }];
    const kinds = selections.map((selection) => real.source_advice([{ bytes: UNKNOWN_MIDI, selection }], 'ggd_invasion', null).advice.kind);
    expect(kinds).toEqual(['unknown', 'fits']);
  });

  it('lists the notes of a source and the drums of a target', () => {
    const notes = (drums: { note: number }[]) => drums.map((d) => d.note);
    const [read, played] = [notes(real.engine_notes('superior_drummer3')), notes(real.engine_drums('superior_drummer3'))];
    expect(read).toEqual(expect.arrayContaining(played));
    expect(read.length).toBeGreaterThan(played.length);
  });

  it('says a source that recognizes every hit fits', () => {
    expect(real.source_advice([auto(MIDI), auto(CHINA_MIDI)], 'ggd_invasion', 'ezdrummer').advice).toEqual({ kind: 'fits' });
  });

  it('throws a typed error for advice on an unknown source or target', () => {
    expect(thrown(() => real.source_advice([auto(MIDI)], 'nope', null))).toEqual({ kind: 'unknownEngine', role: 'source', id: 'nope' });
    expect(thrown(() => real.source_advice([auto(MIDI)], 'ggd_invasion', 'nope'))).toEqual({ kind: 'unknownEngine', role: 'target', id: 'nope' });
  });

  it('builds a sample groove whose every hit the engine it was built for recognizes', () => {
    expect(real.source_advice([auto(real.sample_file('ggd_invasion'))], 'ggd_invasion', null).advice).toEqual({ kind: 'fits' });
  });

  it('judges a batch that lost a quarter of the hits it read heavy', () => {
    expect(real.loss_is_heavy([{ lost: 12, read: 48 }])).toBe(true);
  });

  it('judges the losses of a batch over the hits its files read together', () => {
    expect(real.loss_is_heavy([{ lost: 3, read: 4 }, { lost: 0, read: 96 }])).toBe(false);
  });

  it('throws for a loss of more hits than were read', () => {
    expect(thrown(() => real.loss_is_heavy([{ lost: 2, read: 1 }]))).toMatchObject({ kind: 'internal' });
  });

  it('throws a typed error for a sample of an unknown engine', () => {
    expect(thrown(() => real.sample_file('nope'))).toEqual({ kind: 'unknownEngine', role: 'source', id: 'nope' });
  });

  it('lists the drum families in display order', () => {
    expect(real.family_order()).toEqual(['Kick', 'Snare', 'Toms', 'Hi-Hat', 'Cymbals', 'Percussion', 'Aux']);
  });

  it('gives every drum of the vocabulary a listed family', () => {
    const families = new Set(real.family_order());
    expect(real.canon_catalog().every((c) => families.has(c.family))).toBe(true);
  });

  it('built the note naming table the app reads from this module', () => {
    expect(naming).toEqual(real.note_naming());
  });

  it('throws a typed error for an unknown engine', () => {
    expect(thrown(() => real.engine_drums('nope'))).toEqual({
      kind: 'unknownEngine',
      role: 'target',
      id: 'nope',
    });
  });

  it('throws a typed error for a bad MIDI file', () => {
    expect(kind(() => remapOf(real, new Uint8Array([1, 2])))).toBe('badMidi');
  });

  it('throws a typed error for a bad channel', () => {
    expect(kind(() => remapOf(real, MIDI, {}, '17' as never))).toBe('internal');
  });

  it('throws an internal error for an unrecognized-notes choice the app never sends', () => {
    expect(kind(() => remapOf(real, MIDI, { unrecognized: 'maybe' as never }))).toBe('internal');
  });

  it('throws a typed error for bad overrides', () => {
    expect(kind(() => planOf(real, { overrides: typed<Overrides>({ edits: { bogus: 1 }, srcEdits: {} }) }))).toBe(
      'badOverrides',
    );
  });

  it('throws a typed error for a bad missing-drums choice', () => {
    expect(kind(() => planOf(real, { missing: 'maybe' as never }))).toBe('badMissing');
  });

  it('throws a typed error for a bad preset', () => {
    expect(kind(() => real.parse_preset_file('{}'))).toBe('badPreset');
  });

  it('names a rack after its pair and packs it as gzip', () => {
    const rack = rackOf(real, 'ggd_invasion', 'ezdrummer');
    expect([rack.fileName, rack.packing, rack.xml.startsWith('<?xml')]).toEqual([
      'GetGood Drums Invasion to EZdrummer 3.adg',
      'gzip',
      true,
    ]);
  });

  it('names a preset rack after the preset', () => {
    expect(rackOf(real, 'ggd_invasion', 'ezdrummer', {}, presetName('My kit')).fileName).toBe('My kit.adg');
  });

  it('gives a rack that keeps unknown notes more chains than one that removes them', () => {
    const chains = (unrecognized: 'keep' | 'remove') =>
      rackOf(real, 'ggd_invasion', 'ezdrummer', { unrecognized }).xml.split('<MidiEffectBranchPreset ').length;
    expect(chains('keep')).toBeGreaterThan(chains('remove'));
  });

  it('counts the drums a rack leaves silent', () => {
    expect(rackOf(real, 'superior_drummer3', 'general_midi', { missing: 'drop' }).dropped).toBeGreaterThan(0);
    expect(rackOf(real, 'ggd_invasion', 'ezdrummer').dropped).toBe(0);
  });

  it('throws a typed error for a rack of an unknown engine', () => {
    expect(thrown(() => rackOf(real, 'ggd_invasion', 'nope'))).toEqual({ kind: 'unknownEngine', role: 'target', id: 'nope' });
  });

  it('refuses a blank preset name for a rack', () => {
    expect(kind(() => rackOf(real, 'ggd_invasion', 'ezdrummer', {}, ' ' as never))).toBe('badPreset');
  });
});

describe('test stub', () => {
  it('returns the same engine catalog fields as the real module', () => {
    expect(first(stub.engine_catalog())).toEqual(first(real.engine_catalog()));
  });

  it('returns the same engine drum fields as the real module', () => {
    expect(first(stub.engine_drums('ezdrummer'))).toEqual(first(real.engine_drums('ezdrummer')));
  });

  it('returns the same engine note fields as the real module', () => {
    expect(first(stub.engine_notes('ggd_invasion'))).toEqual(first(real.engine_notes('ggd_invasion')));
  });

  it('returns the same canon catalog fields as the real module', () => {
    expect(first(stub.canon_catalog())).toEqual(first(real.canon_catalog()));
  });

  it('returns the same plan row fields as the real module', () => {
    expect(first(planOf(stub))).toEqual(first(planOf(real)));
  });

  it('returns the same preset fields as the real module', () => {
    expect(keys(stub.parse_preset_file(PRESET_FIXTURE))).toEqual(keys(real.parse_preset_file(PRESET_FIXTURE)));
  });

  it('returns the same family order as the real module', () => {
    expect(stub.family_order()).toEqual(real.family_order());
  });

  it('asks of a kit beside a channel 10 the target lacks, counting only the hits it would drop', () => {
    const kitBesideTambourine = new Uint8Array([
      0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, 2, 0, 0x60,
      0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, 0x0c,
      0x00, 0x90, 0x24, 0x64, 0x30, 0x80, 0x24, 0x00,
      0x00, 0xff, 0x2f, 0x00,
      0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, 0x14,
      0x00, 0x99, 0x36, 0x64, 0x30, 0x89, 0x36, 0x00,
      0x00, 0x99, 0x7f, 0x64, 0x30, 0x89, 0x7f, 0x00,
      0x00, 0xff, 0x2f, 0x00,
    ]);
    const question = real.auto_question(kitBesideTambourine, 'general_midi', 'ggd_invasion', NO_EDITS, 'nearest', 'remove');
    expect(question?.why).toEqual({ kind: 'channelTenUnplayed', dropped: 1, target: 'ggd_invasion' });
  });

  it('returns the same remap fields as the real module', () => {
    const [s, r] = [done(remapOf(stub, MIDI)), done(remapOf(real, MIDI))];
    expect(keys(s)).toEqual(keys(r));
    expect(keys(s.report)).toEqual(keys(r.report));
  });

  it('returns the same rack fields as the real module', () => {
    const [s, r] = [rackOf(stub, 'ggd_invasion', 'ezdrummer'), rackOf(real, 'ggd_invasion', 'ezdrummer')];
    expect([keys(s), s.packing]).toEqual([keys(r), r.packing]);
  });

  it('throws the same error for a rack of an unknown engine as the real module', () => {
    expect(thrown(() => rackOf(stub, 'ggd_invasion', 'nope'))).toEqual(thrown(() => rackOf(real, 'ggd_invasion', 'nope')));
  });

  it('returns a sample as bytes, as the real module does', () => {
    const [s, r] = [stub.sample_file('ggd_invasion'), real.sample_file('ggd_invasion')];
    expect([s.constructor, Array.from(s.slice(0, 4))]).toEqual([r.constructor, Array.from(r.slice(0, 4))]);
  });

  it('throws the same error for a sample of an unknown engine as the real module', () => {
    expect(thrown(() => stub.sample_file('nope'))).toEqual(thrown(() => real.sample_file('nope')));
  });

  it('uses only drum keys the real vocabulary has', () => {
    const vocabulary = new Map(real.canon_catalog().map((c) => [c.canon, c]));
    const report = done(remapOf(stub, MIDI)).report;
    const used = [
      ...stub.engine_drums('ezdrummer').map((d) => d.canon),
      ...stub.engine_notes('ggd_invasion').map((d) => d.canon),
      ...stub.canon_catalog().map((c) => c.canon),
      ...planOf(stub).map((r) => r.canon),
      ...Object.keys(report.fallbackUsed),
      ...Object.values(report.fallbackUsed).map((tally) => tally.standIn),
      ...Object.keys(report.dropped),
    ];
    expect(used.filter((c) => !vocabulary.has(canon(c)))).toEqual([]);
  });

  it('uses the real vocabulary labels and families', () => {
    const vocabulary = new Map(real.canon_catalog().map((c) => [c.canon, c]));
    for (const c of stub.canon_catalog()) expect(c).toEqual(vocabulary.get(c.canon));
  });
});
