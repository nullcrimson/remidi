import { useCallback } from 'react';
import { wasmUnavailable } from '../engine/errors';
import type { LoadedFile } from '../setup/files';
import { countRefused } from './files/refused';
import type { OnFiles } from './files/takeFiles';
import type { LoadMidiremap } from '../engine/midiremap';
import type { NoticeLine } from '../ui/notice';
import type { Locale, Message } from '../generated/i18n';
import { listed } from '../locale/list';
import { useLocale } from '../locale/localeContext';
import { importPresets, type ImportResult } from '../presets/presetImport';
import type { FocusTarget } from './focusTarget';
import type { SavedMappings } from '../presets/useSavedMappings';
import { track } from '../stats/stats';

/** The notice for files the browser could not read, listing them in the words of `locale`. */
function unreadableNotice(names: string[], locale: Locale): Message {
  return { id: 'files-unreadable', args: { names: listed(locale, names), count: names.length } };
}

/** Where files taken in go, and what taking them in reads and reports to. */
export interface IntakeSetup {
  load: LoadMidiremap;
  storeFiles: (files: LoadedFile[], skipped: string[]) => void;
  src: string | null;
  tgt: string | null;
  saved: Pick<SavedMappings, 'add'>;
  notify: (lines: NoticeLine[]) => void;
  focus: (target: FocusTarget) => void;
}

/**
 * Takes files picked, dropped or made as a sample: MIDI files join the list and focus moves to the next
 * missing step (FROM, TO, then Convert); presets are imported once `load` has yielded the
 * converter module, so one dropped while it loads is not lost; unreadable files and
 * import results are reported through `notify`, in one notice.
 */
export function useFileIntake({
  load,
  storeFiles,
  src,
  tgt,
  saved,
  notify,
  focus,
  via,
}: IntakeSetup & { via: 'picker' | 'drop' | 'sample' }): OnFiles {
  const { add } = saved;
  const { locale } = useLocale().translator;
  return useCallback<OnFiles>(
    (files, skipped, presets = [], unreadable = { mid: [], presets: [] }) => {
      const names = [...unreadable.mid, ...unreadable.presets];
      countRefused(skipped, names.length);
      const unread: NoticeLine[] = names.length > 0 ? [{ message: unreadableNotice(names, locale) }] : [];
      if (presets.length > 0) {
        void load()
          .then(
            (core) => add((now) => importPresets(presets, now, core.parsePresetFile)),
            (err: unknown): ImportResult => ({
              presets: [],
              lines: presets.map((p): NoticeLine => ({ failed: p.name, error: wasmUnavailable(err) })),
              skipped: 0,
              failed: presets.length,
            }),
          )
          .then(({ lines, skipped, failed }) => {
            track('preset-imported', { files: presets.length, skipped, failed });
            notify([...unread, ...lines]);
          });
      } else if (unread.length > 0) {
        notify(unread);
      }
      if (files.length === 0 && skipped.length === 0) return;
      storeFiles(files, skipped);
      if (files.length === 0) return;
      track('midi-added', { files: files.length, via, unreadable: unreadable.mid.length });
      focus(src === null ? 'from' : tgt === null ? 'to' : 'convert');
    },
    [load, storeFiles, src, tgt, add, notify, focus, via, locale],
  );
}
