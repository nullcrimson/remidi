import type { Message } from '../generated/i18n';
import { toAppError } from '../engine/errors';
import { MAPPINGS_CAP, uniqueName, type SavedMapping } from './mappings';
import type { LoadedPreset } from '../engine/midiremap';
import type { NoticeLine } from '../ui/notice';
import type { PresetContent } from './presetFile';

/** A preset file's name and text, read for import. */
export interface PresetText {
  name: string;
  text: string;
}

const atCap = (file: string): NoticeLine => ({ message: { id: 'import-at-cap', args: { file, cap: MAPPINGS_CAP } } });

/** Why a loaded preset lost edits, or null when it kept them all. */
export function skippedNotice(name: string, skipped: number): Message | null {
  if (skipped === 0) return null;
  return { id: 'preset-skipped', args: { name, count: skipped } };
}

/** What reading preset files gave: the presets to add, one notice line per file, the edits skipped and the files refused. */
export interface ImportResult {
  presets: PresetContent[];
  lines: NoticeLine[];
  skipped: number;
  failed: number;
}

/**
 * Reads preset files through `parse` into presets to add to `existing`, up to the cap. Names are
 * made unique against `existing` and earlier files in the batch.
 */
export function importPresets(
  files: PresetText[],
  existing: SavedMapping[],
  parse: (json: string) => LoadedPreset,
): ImportResult {
  const result: ImportResult = { presets: [], lines: [], skipped: 0, failed: 0 };
  const refuse = (line: NoticeLine) => {
    result.lines.push(line);
    result.failed += 1;
  };
  for (const file of files) {
    let preset: LoadedPreset;
    try {
      preset = parse(file.text);
    } catch (err) {
      refuse({ failed: file.name, error: toAppError(err) });
      continue;
    }
    if (existing.length + result.presets.length >= MAPPINGS_CAP) {
      refuse(atCap(file.name));
      continue;
    }
    const name = uniqueName(preset.name, [...existing, ...result.presets].map((p) => p.name));
    const skipped = preset.skipped.length;
    result.presets.push({ name, src: preset.src, tgt: preset.tgt, edits: preset.edits, srcEdits: preset.srcEdits });
    result.lines.push({
      message: skipped > 0 ? { id: 'import-done-skipped', args: { name, count: skipped } } : { id: 'import-done', args: { name } },
    });
    result.skipped += skipped;
  }
  return result;
}
