import { describe, expect, it, vi } from 'vitest';
import { openFolders } from '../../../src/convert/files/droppedFiles';
import { takeFiles } from '../../../src/convert/files/takeFiles';

const path = (within: string, name: string) => `${within}/${name}`;

type Made = (within: string) => FileSystemEntry;

const file = (name: string, readable = true): Made => (within) => ({
  name,
  fullPath: path(within, name),
  isFile: true,
  isDirectory: false,
  file: (resolve: (f: File) => void, reject: (e: Error) => void) => (readable ? resolve(new File(['x'], name)) : reject(new Error('gone'))),
} as Partial<FileSystemFileEntry> as FileSystemFileEntry);

/** A folder whose reader gives its entries two at a time, as a browser gives them a hundred at a time. */
const folder = (name: string, entries: Made[], readable = true): ((within?: string) => FileSystemDirectoryEntry) => (within = '') => ({
  name,
  fullPath: path(within, name),
  isFile: false,
  isDirectory: true,
  createReader: () => {
    const left = entries.map((made) => made(path(within, name)));
    return {
      readEntries: (resolve: (batch: FileSystemEntry[]) => void, reject: (e: Error) => void) =>
        (readable ? resolve(left.splice(0, 2)) : reject(new Error('denied'))),
    };
  },
} as Partial<FileSystemDirectoryEntry> as FileSystemDirectoryEntry);

const opened = async (...folders: FileSystemDirectoryEntry[]) => {
  const { files, ...rest } = await openFolders(folders);
  return { files: files.map((f) => f.name), ...rest };
};

describe('openFolders', () => {
  it('finds the MIDI files of every folder, however many batches they come in, in the order of their paths', async () => {
    const pack = folder('Pack', [file('10.mid'), file('2.mid'), file('1.MIDI'), folder('Fills', [file('1.mid')]), file('notes.txt')]);
    expect(await opened(pack())).toEqual({
      files: ['Pack/1.MIDI', 'Pack/2.mid', 'Pack/10.mid', 'Pack/Fills/1.mid'],
      unreadable: [],
      empty: [],
    });
  });

  it('leaves out hidden files and folders', async () => {
    const pack = folder('Pack', [file('beat.mid'), file('._beat.mid'), folder('.trash', [file('old.mid')])]);
    expect((await opened(pack())).files).toEqual(['Pack/beat.mid']);
  });

  it('names the folders that hold no MIDI file', async () => {
    expect(await opened(folder('Samples', [file('kick.wav')])(), folder('Empty', [])())).toEqual({ files: [], unreadable: [], empty: ['Samples', 'Empty'] });
  });

  it('names what could not be read and takes the rest', async () => {
    const pack = folder('Pack', [file('good.mid'), file('gone.mid', false), folder('Locked', [], false)]);
    expect(await opened(pack())).toEqual({ files: ['Pack/good.mid'], unreadable: ['Pack/gone.mid', 'Pack/Locked'], empty: [] });
  });
});

describe('takeFiles with folders', () => {
  it('tells of a folder without a MIDI file as skipped and of what could not be read as unreadable', async () => {
    const onFiles = vi.fn();
    await takeFiles([], onFiles, { empty: ['Samples'], unreadable: ['Pack/gone.mid'] });
    expect(onFiles.mock.calls).toEqual([[[], ['Samples'], [], { mid: ['Pack/gone.mid'], presets: [] }]]);
  });
});
