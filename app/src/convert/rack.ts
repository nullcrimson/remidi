import { engineName, type EnginePair } from '../engine/enginePair';
import type { Midiremap, Overrides, PairSetup, PresetName, RackFile } from '../engine/midiremap';
import type { NoticeLine } from '../ui/notice';
import { editCount, knownEdits, type KnownEdits } from '../setup/overrides';
import type { SavedMapping } from '../presets/mappings';
import type { Remapper } from './useRemapper';
import { saveBlob } from '../browser/download';
import { toAppError } from '../engine/errors';
import { packed } from './packing';
import { track } from '../stats/stats';
import { meet } from '../stats/trouble';
import { skippedNotice } from '../presets/presetImport';

/** The status notice and where it shows: above the saved mappings, there and in the open editor, or under the summary row of `pair`. */
export type Notice = { lines: NoticeLine[]; at: 'engines' | 'editor' } | { lines: NoticeLine[]; at: 'summary'; pair: EnginePair };

interface RackSettings extends Omit<PairSetup, 'overrides'> {
  targetName: string;
}

/** What an Ableton rack is made from: the open mapping of step 2, or a saved preset with its checked edits. */
type RackRequest = RackSettings & (
  | { where: 'summary'; edits: Overrides; presetName?: PresetName }
  | { where: 'preset'; edits: KnownEdits; presetName: PresetName }
);

function savedLine(file: RackFile, target: string): NoticeLine {
  if (file.dropped > 0) {
    return { message: { id: 'rack-saved-dropped', args: { file: file.fileName, target, count: file.dropped } } };
  }
  return { message: { id: 'rack-saved', args: { file: file.fileName, target } } };
}

function skippedLines(rack: RackRequest): NoticeLine[] {
  if (rack.where === 'summary') return [];
  const skipped = skippedNotice(rack.presetName, rack.edits.skipped);
  return skipped ? [{ message: skipped }] : [];
}

/**
 * Saves the Ableton rack `rack` asks for and returns the notice that says how to load it, or
 * why it could not be made; `onDownloaded` hears of a rack that was saved.
 */
function saveRack(core: Midiremap, rack: RackRequest, onDownloaded: () => void): NoticeLine[] {
  const { pair, edits, missing, unrecognized, presetName } = rack;
  const overrides = { edits: edits.edits, srcEdits: edits.srcEdits };
  let file: RackFile;
  try {
    file = core.remapRack({ pair, overrides, missing, unrecognized }, presetName);
  } catch (err) {
    meet('rack-failed');
    return [{ rackFailed: toAppError(err) }];
  }
  saveBlob(packed(file.packing, file.xml), file.fileName);
  track('rack-downloaded', { where: rack.where, edited: editCount(edits) > 0 });
  onDownloaded();
  return [savedLine(file, rack.targetName), ...skippedLines(rack)];
}

/** What the rack downloads read from the converter: the module, the open pair and its edits, and the settings. */
type RackSource = Pick<Remapper, 'core' | 'pair' | 'editor' | 'engines' | 'missing' | 'unrecognized'>;

/**
 * The two rack downloads: the open mapping's, whose notice shows under the summary row, and a
 * saved preset's, made from that preset alone, whose notice shows above the saved mappings.
 * `onDownloaded` hears of each one saved.
 */
export function rackDownloads(source: RackSource, openPreset: SavedMapping | undefined, show: (notice: Notice) => void, onDownloaded: () => void) {
  const { core, pair, editor, engines, missing, unrecognized } = source;
  return {
    summary: () => {
      if (core === null || pair === null) return;
      const lines = saveRack(core, {
        where: 'summary',
        pair,
        targetName: engineName(engines, pair.tgt),
        edits: editor,
        missing,
        unrecognized,
        presetName: openPreset?.name,
      }, onDownloaded);
      show({ lines, at: 'summary', pair });
    },
    preset: (m: SavedMapping) => {
      if (core === null) return;
      const lines = saveRack(core, {
        where: 'preset',
        pair: { src: m.src, tgt: m.tgt },
        targetName: engineName(engines, m.tgt),
        edits: knownEdits(m, editor.vocabulary),
        missing,
        unrecognized,
        presetName: m.name,
      }, onDownloaded);
      show({ lines, at: 'engines' });
    },
  };
}
