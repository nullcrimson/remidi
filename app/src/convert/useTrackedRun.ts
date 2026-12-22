import { useCallback } from 'react';
import { eventChannel } from '../setup/channel';
import { kindCounts } from '../engine/errors';
import type { LoadedFile } from '../setup/files';
import type { EngineId } from '../engine/midiremap';
import { editCount } from '../setup/overrides';
import { track } from '../stats/stats';
import { convertedProps } from '../report/lossProps';
import { offeredAdvice, suggestedEngine } from './source/sourceOffer';
import type { Converter } from './run/converter';
import type { ConvertSetup } from './selection/convertSetup';
import type { useConverter } from './run/useConverter';

/** The engine the advice for `setup` over `files` suggests, as `converted` sends it. */
async function suggestionOf(converter: Converter, files: LoadedFile[], { pair, channel, overrides }: ConvertSetup): Promise<EngineId | '' | 'advice-failed'> {
  try {
    const advised = await converter.advice(files, channel, pair.src, pair.tgt);
    return suggestedEngine(offeredAdvice(advised, pair.src, pair.tgt, overrides.srcEdits)) ?? '';
  } catch {
    return 'advice-failed';
  }
}

/**
 * A run of the converter from the setup it is handed, under that setup's key, and what came
 * of it sent as `convert-failed`, `file-failed` and `converted`, each read from the setup and,
 * for a run of every file in `picked`, the advice the converter gives for that setup, never
 * from the screen's state when the run ends.
 */
export function useTrackedRun(runConvert: ReturnType<typeof useConverter>['convert'], converter: Converter, picked: LoadedFile[]) {
  return useCallback(
    async (setup: ConvertSetup, files?: LoadedFile[]) => {
      const outcome = await runConvert(setup, files);
      if (outcome === null) return;
      const { pair, channel, overrides } = setup;
      if (outcome.kind === 'failed') {
        track('convert-failed', { from: pair.src, to: pair.tgt, kind: outcome.error.kind });
        return;
      }
      const suggested = files === undefined ? await suggestionOf(converter, picked, setup) : '';
      for (const [kind, files] of kindCounts(outcome.failed.map((file) => file.error))) track('file-failed', { kind, files });
      track('converted', convertedProps(pair, outcome.ok, outcome.failed.length, {
        channel: eventChannel(outcome.ok, channel),
        missing: setup.missing,
        edited: editCount(overrides) > 0,
        preset: setup.presetId !== null,
        closer: suggested,
        via: setup.via,
        asked: setup.asked,
      }));
    },
    [runConvert, converter, picked],
  );
}

/** A run of the converter, as `useTrackedRun` makes it. */
export type TrackedRun = ReturnType<typeof useTrackedRun>;
