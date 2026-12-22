import type { Damage, Part, PartSummary, Report } from '../engine/midiremap';
import type { PickedParts } from './part';

export const MID_EXTENSIONS = ['.mid', '.midi'];

/** Which of `extensions` the file name ends with, in any case. */
export const extensionOf = (name: string, extensions: readonly string[]) =>
  extensions.find((ext) => name.toLowerCase().endsWith(ext));

/** A MIDI file's name without its `.mid` or `.midi`. */
export function withoutMidExtension(name: string): string {
  const ext = extensionOf(name, MID_EXTENSIONS);
  return ext === undefined ? name : name.slice(0, -ext.length);
}

/** A preset file's name and text, read for import. */
export interface PresetText {
  name: string;
  text: string;
}

export interface LoadedFile {
  bytes: Uint8Array;
  name: string;
  /** The parts picked as the file's drums, when the user picked them. */
  parts?: PickedParts;
}

export interface FileResult {
  name: string;
  url: string;
  bytes: Uint8Array;
  report: Report;
  damage: Damage[];
  /** The file it was converted from. */
  input: LoadedFile;
  picked: Part[];
  /** Parts left as they are beside channel-10 drums in their track, offered to convert too. */
  offers: PartSummary[];
}
