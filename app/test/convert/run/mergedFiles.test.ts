import { describe, expect, it } from 'vitest';
import { mergedFiles } from '../../../src/convert/run/mergedFiles';

const file = (name: string, byte = 0) => ({ name, bytes: new Uint8Array([byte]) });
const listed = (merged: ReturnType<typeof mergedFiles>) => merged?.files.map((f) => [f.name, f.bytes[0]]);

describe('files added to the list', () => {
  it('that share a name all stay, the later ones numbered', () => {
    const merged = mergedFiles([], [file('beat.mid', 1), file('fill.mid', 2), file('beat.mid', 3), file('beat.mid', 4)]);
    expect(listed(merged)).toEqual([['beat.mid', 1], ['fill.mid', 2], ['beat-2.mid', 3], ['beat-3.mid', 4]]);
    expect(merged?.replaced).toEqual([]);
  });

  it('never take the name another one came with', () => {
    const merged = mergedFiles([], [file('beat.MIDI', 1), file('beat.MIDI', 2), file('beat-2.MIDI', 3)]);
    expect(listed(merged)).toEqual([['beat.MIDI', 1], ['beat-3.MIDI', 2], ['beat-2.MIDI', 3]]);
  });

  it('replace the listed file of their name', () => {
    const merged = mergedFiles([file('beat.mid', 1), file('fill.mid', 2)], [file('beat.mid', 3)]);
    expect(listed(merged)).toEqual([['beat.mid', 3], ['fill.mid', 2]]);
    expect(merged?.replaced).toEqual(['beat.mid']);
  });

  it('take no listed file the place it only got a number for', () => {
    const merged = mergedFiles([file('take-2.mid', 60)], [file('take.mid', 80), file('take.mid', 99)]);
    expect(listed(merged)).toEqual([['take-2.mid', 60], ['take.mid', 80], ['take-3.mid', 99]]);
    expect(merged?.replaced).toEqual([]);
  });
});
