import { useEffect, useRef } from 'react';
import { onPageLeft } from '../browser/pageLeft';
import type { LoadedFile } from '../setup/files';
import { track } from '../stats/stats';
import type { StatEvents } from '../stats/umami';
import { fileBand } from './files/refused';
import { isConverted } from './run/useConverter';
import type { Remapper } from './useRemapper';

function waitingFor({ pair, questions, conversion }: Remapper): StatEvents['left-unconverted']['waiting'] {
  if (conversion.conv.kind === 'running') return 'running';
  if (pair === null) return 'engines';
  return questions.waiting.size > 0 ? 'parts' : 'nothing';
}

/** Counts a page that goes away with a file added that no conversion followed, and what converting waited for. */
export function useLeftUnconverted(remapper: Remapper): void {
  const { files, conversion } = remapper;
  const done = isConverted(conversion.conv);
  const followed = useRef(new WeakSet<LoadedFile>());
  useEffect(() => {
    if (done) for (const file of files) followed.current.add(file);
  }, [done, files]);
  const waiting = waitingFor(remapper);
  useEffect(() => {
    if (files.length === 0) return;
    return onPageLeft(() => {
      if (files.some((file) => !followed.current.has(file))) track('left-unconverted', { waiting, files: fileBand(files.length) });
    });
  }, [files, waiting]);
}
