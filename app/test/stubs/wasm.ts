import type * as Wasm from '@wasm';
import { vi } from 'vitest';
import { presetName, typed } from '../typed';
import { byCanon } from '../../src/engine/canon';
import { byNote } from '../../src/engine/notes';

const init = vi.fn<() => Promise<unknown>>(async () => ({}));
export default init;

export const engine_catalog = vi.fn<typeof Wasm.engine_catalog>(() => typed<Wasm.Engine[]>([
  { id: 'ggd_invasion', name: 'GGD Invasion', fullName: 'GetGood Drums Invasion' },
  { id: 'ezdrummer', name: 'EZdrummer', fullName: 'Toontrack EZdrummer 3' },
]));

const unknownEngine = (role: Wasm.Role, id: string): Wasm.WasmError => ({
  kind: 'unknownEngine',
  role,
  id,
});

export const engine_drums = vi.fn<typeof Wasm.engine_drums>((tgt) => {
  if (tgt === 'nope') throw unknownEngine('target', tgt);
  return typed<Wasm.Drum[]>([
    { note: 36, canon: 'kick.main', label: 'Kick', family: 'Kick' },
    { note: 38, canon: 'snare1.hit', label: 'Snare', family: 'Snare' },
    { note: 37, canon: 'snare1.sidestick', label: 'Side Stick', family: 'Snare' },
    { note: 48, canon: 'tom.rack1.hit', label: 'Rack Tom 1', family: 'Toms' },
    { note: 42, canon: 'hat.closed', label: 'Hi-Hat Closed', family: 'Hi-Hat' },
    { note: 49, canon: 'crash.1.hit', label: 'Crash 1', family: 'Cymbals' },
  ]);
});

export const engine_notes = vi.fn<typeof Wasm.engine_notes>(() => typed<Wasm.Drum[]>([
  { note: 24, canon: 'kick.main', label: 'Kick', family: 'Kick' },
  { note: 26, canon: 'snare1.hit', label: 'Snare', family: 'Snare' },
  { note: 60, canon: 'china.1.hit', label: 'China 1', family: 'Cymbals' },
]));

export const canon_catalog = vi.fn<typeof Wasm.canon_catalog>(() => typed<Wasm.CanonEntry[]>([
  { canon: 'kick.main', label: 'Kick', family: 'Kick' },
  { canon: 'snare1.hit', label: 'Snare', family: 'Snare' },
  { canon: 'china.1.hit', label: 'China 1', family: 'Cymbals' },
]));

export const family_order = vi.fn<typeof Wasm.family_order>(() => [
  'Kick', 'Snare', 'Toms', 'Hi-Hat', 'Cymbals', 'Percussion', 'Aux',
]);

const BASE_ROWS = typed<Wasm.VoicePlan[]>([
  { canon: 'kick.main', label: 'Kick', family: 'Kick', srcNotes: [24], defaultTgtNote: 36, outcome: { status: 'direct', note: 36 } },
  { canon: 'snare1.hit', label: 'Snare', family: 'Snare', srcNotes: [26], defaultTgtNote: 38, outcome: { status: 'direct', note: 38 } },
  { canon: 'hat.open3', label: 'Hi-Hat Open 3', family: 'Hi-Hat', srcNotes: [47], defaultTgtNote: 46, outcome: { status: 'fallback', standIn: 'hat.open1', note: 46, otherDrum: false } },
  { canon: 'china.1.hit', label: 'China 1', family: 'Cymbals', srcNotes: [59], defaultTgtNote: null, outcome: { status: 'dropped', otherDrum: true } },
  { canon: 'hat.cc', label: 'Hi-Hat CC', family: 'Hi-Hat', srcNotes: [4], defaultTgtNote: null, outcome: { status: 'dropped', otherDrum: false } },
]);

export const parse_preset_file = vi.fn<typeof Wasm.parse_preset_file>((json) => {
  const p = JSON.parse(json) as Partial<Wasm.LoadedPreset> & { name: string; src: string; tgt: string };
  return { name: presetName(p.name), src: p.src, tgt: p.tgt, edits: p.edits ?? {}, srcEdits: p.srcEdits ?? {}, skipped: [] };
});

export const plan = vi.fn<typeof Wasm.plan>((_src, _tgt, overrides) => {
  const rows = BASE_ROWS.map((r) => ({ ...r, srcNotes: [...r.srcNotes] }));
  for (const [canon, note] of byCanon(overrides?.edits ?? {})) {
    const row = rows.find((r) => r.canon === canon);
    if (row) row.outcome = { status: 'direct', note };
  }
  for (const [note, canon] of byNote(overrides?.srcEdits ?? {})) {
    for (const r of rows) r.srcNotes = r.srcNotes.filter((n) => n !== note);
    const row = rows.find((r) => r.canon === canon);
    if (row) row.srcNotes = [note, ...row.srcNotes];
  }
  return rows;
});

export const REMAP_BYTES = new Uint8Array([77, 84, 104, 100]);

export const remap = vi.fn<typeof Wasm.remap>(() => ({
  kind: 'done',
  picked: [],
  offers: [],
  bytes: REMAP_BYTES,
  damage: [],
  report: typed<Wasm.Report>({
    unmappedSource: {},
    fallbackUsed: { 'hat.open3': { standIn: 'hat.open1', note: 46, count: 2 } },
    dropped: { 'china.1.hit': 1 },
    untouched: 5,
    converted: 40,
    merged: 0,
    read: 41,
    lost: 1,
  }),
}));

export const file_parts = vi.fn<typeof Wasm.file_parts>(() => ({ parts: [], asks: null }));

export const RACK_XML = '<?xml version="1.0" encoding="UTF-8"?>\n<Ableton/>\n';

export const remap_rack = vi.fn<typeof Wasm.remap_rack>((src, tgt, _overrides, _missing, _unrecognized, presetName) => {
  if (src === 'nope') throw unknownEngine('source', src);
  if (tgt === 'nope') throw unknownEngine('target', tgt);
  return { fileName: `${presetName ?? 'GGD Invasion to EZdrummer'}.adg`, xml: RACK_XML, packing: 'gzip', dropped: 0 };
});

export const source_advice = vi.fn<typeof Wasm.source_advice>((_files, src, tgt) =>
  typed<Wasm.Advised>({ source: src, target: tgt ?? null, advice: { kind: 'fits' }, closest: [] }));

const SAMPLE_BYTES = new Uint8Array([77, 84, 104, 100, 0, 0, 0, 6]);

export const loss_is_heavy = vi.fn<typeof Wasm.loss_is_heavy>((losses) => {
  const [lost, read] = losses.reduce(([l, r], loss) => [l + loss.lost, r + loss.read], [0, 0]);
  return read > 0 && 4 * lost >= read;
});

export const sample_file = vi.fn<typeof Wasm.sample_file>((engine) => {
  if (engine === 'nope') throw unknownEngine('source', engine);
  return SAMPLE_BYTES;
});
