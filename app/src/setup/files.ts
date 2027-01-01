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

/** The name of the file at `path`, without its folders. */
export const baseName = (path: string) => path.slice(path.lastIndexOf('/') + 1);

export interface LoadedFile {
  bytes: Uint8Array;
  /** Its file name; its path, as `Grooves/Fills/01.mid`, when it came in a folder. */
  name: string;
  /** The parts picked as the file's drums, when the user picked them. */
  parts?: PickedParts;
}

export interface ConvertedFile {
  /** The file it was converted from. */
  input: LoadedFile;
  bytes: Uint8Array<ArrayBuffer>;
  report: Report;
  damage: Damage[];
  picked: Part[];
  /** Parts left as they are beside channel-10 drums in their track, offered to convert too. */
  offers: PartSummary[];
}

/** A converted file under the name it is saved as. */
export interface FileResult extends ConvertedFile {
  name: string;
}
