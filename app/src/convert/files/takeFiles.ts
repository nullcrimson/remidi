import { extensionOf, MID_EXTENSIONS, type LoadedFile } from '../../setup/files';
import type { PresetText } from '../../presets/presetImport';

const PRESET_EXTENSIONS = ['.json'];

/** The value of a file input's `accept`: every extension `splitFiles` takes in. */
export const ACCEPT_EXTENSIONS = [...MID_EXTENSIONS, ...PRESET_EXTENSIONS].join(',');

const isMid = (name: string) => extensionOf(name, MID_EXTENSIONS) !== undefined;

const isPreset = (name: string) => extensionOf(name, PRESET_EXTENSIONS) !== undefined;

/** A file picked or dropped; one from a dropped folder is named by its path. */
export type TakenFile = Pick<File, 'name' | 'arrayBuffer' | 'text'>;

/** Splits picked or dropped files into MIDI files, preset files and the names of the rest. */
export function splitFiles(files: TakenFile[]): { mid: TakenFile[]; presets: TakenFile[]; skipped: string[] } {
  return {
    mid: files.filter((f) => isMid(f.name)),
    presets: files.filter((f) => isPreset(f.name)),
    skipped: files.filter((f) => !isMid(f.name) && !isPreset(f.name)).map((f) => f.name),
  };
}

/** The names of the files the browser could not read, MIDI files and preset files apart. */
interface UnreadableFiles {
  mid: string[];
  presets: string[];
}

/**
 * Receives what was picked or dropped: MIDI files, names skipped for their type, preset
 * files, and the files the browser could not read. All are empty for a drop that held no file.
 */
export type OnFiles = (
  files: LoadedFile[],
  skipped: string[],
  presets?: PresetText[],
  unreadable?: UnreadableFiles,
) => void;

async function readEach<T>(files: TakenFile[], read: (f: TakenFile) => Promise<T>): Promise<{ read: T[]; failed: string[] }> {
  const settled = await Promise.allSettled(files.map(read));
  return {
    read: settled.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
    failed: files.filter((_, i) => settled[i].status === 'rejected').map((f) => f.name),
  };
}

/**
 * Reads picked or dropped files and hands MIDI and preset files to `onFiles`. `folders` names the
 * dropped folders without a MIDI file, told as skipped, and what in folders could not be read.
 */
export async function takeFiles(
  list: TakenFile[],
  onFiles: OnFiles,
  folders: { empty: string[]; unreadable: string[] } = { empty: [], unreadable: [] },
): Promise<void> {
  const { mid, presets, skipped } = splitFiles(list);
  if (list.length + folders.empty.length + folders.unreadable.length === 0) return;
  const [loaded, texts] = await Promise.all([
    readEach(mid, async (f): Promise<LoadedFile> => ({ bytes: new Uint8Array(await f.arrayBuffer()), name: f.name })),
    readEach(presets, async (f): Promise<PresetText> => ({ name: f.name, text: await f.text() })),
  ]);
  onFiles(loaded.read, [...skipped, ...folders.empty], texts.read, { mid: [...loaded.failed, ...folders.unreadable], presets: texts.failed });
}
