/** @file `file-selector` costs 1.6 kB, more than the size budget has left, and gives a folder's files without leaving any out. */

import { extensionOf, MID_EXTENSIONS } from '../../setup/files';
import type { TakenFile } from './takeFiles';

/** What a drop held: its files, and the folders among them, not opened yet. */
interface Dropped {
  files: File[];
  folders: FileSystemDirectoryEntry[];
}

const isFolder = (entry: FileSystemEntry | null): entry is FileSystemDirectoryEntry => entry?.isDirectory === true;

const isFile = (entry: FileSystemEntry): entry is FileSystemFileEntry => entry.isFile;

/** Reads what `transfer` holds. The browser empties it once the drop event is over, so this is called within it. */
export function droppedFiles(transfer: DataTransfer | null): Dropped {
  const items = Array.from(transfer?.items ?? []).filter((item) => item.kind === 'file');
  if (items.length === 0) return { files: Array.from(transfer?.files ?? []), folders: [] };
  const dropped: Dropped = { files: [], folders: [] };
  for (const item of items) {
    const entry = item.webkitGetAsEntry();
    const file = item.getAsFile();
    if (isFolder(entry)) dropped.folders.push(entry);
    else if (file) dropped.files.push(file);
  }
  return dropped;
}

/** Where `entry` lies, from the dropped folder on: `Grooves/Fills/01.mid`. */
const pathOf = (entry: FileSystemEntry) => entry.fullPath.replace(/^\//, '');

/** Everything in `folder`. A reader gives its entries in batches, and an empty one at the end. */
async function entriesOf(folder: FileSystemDirectoryEntry): Promise<FileSystemEntry[]> {
  const reader = folder.createReader();
  const all: FileSystemEntry[] = [];
  for (;;) {
    const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
    if (batch.length === 0) return all;
    all.push(...batch);
  }
}

/** The MIDI files found in folders, each named by its path, and the paths the browser could not read. */
interface Found {
  files: TakenFile[];
  unreadable: string[];
}

/** Opens `folder` and the folders in it. Hidden entries are left out: macOS puts a `._beat.mid` that is no MIDI file beside `beat.mid`. */
async function midiIn(folder: FileSystemDirectoryEntry): Promise<Found> {
  let entries: FileSystemEntry[];
  try {
    entries = await entriesOf(folder);
  } catch {
    return { files: [], unreadable: [pathOf(folder)] };
  }
  const found = await Promise.all(entries.filter((e) => !e.name.startsWith('.')).map(async (entry): Promise<Found> => {
    if (isFolder(entry)) return midiIn(entry);
    if (!isFile(entry) || extensionOf(entry.name, MID_EXTENSIONS) === undefined) return { files: [], unreadable: [] };
    const name = pathOf(entry);
    try {
      const file = await new Promise<File>((resolve, reject) => entry.file(resolve, reject));
      return { files: [{ name, arrayBuffer: () => file.arrayBuffer(), text: () => file.text() }], unreadable: [] };
    } catch {
      return { files: [], unreadable: [name] };
    }
  }));
  return { files: found.flatMap((f) => f.files), unreadable: found.flatMap((f) => f.unreadable) };
}

/** The MIDI files in `folders`, in the order of their paths; `empty` names the folders that hold none. */
export async function openFolders(folders: FileSystemDirectoryEntry[]): Promise<Found & { empty: string[] }> {
  const opened = await Promise.all(folders.map(midiIn));
  return {
    files: opened.flatMap((f) => f.files).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
    unreadable: opened.flatMap((f) => f.unreadable),
    empty: folders.filter((_, i) => opened[i].files.length + opened[i].unreadable.length === 0).map((f) => f.name),
  };
}
