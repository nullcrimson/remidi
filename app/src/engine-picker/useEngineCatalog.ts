import { useEffect, useEffectEvent, useState } from 'react';
import { errorDetail, toAppError, wasmUnavailable, type AppError } from '../engine/errors';
import { errorLine } from '../stats/crash';
import { track } from '../stats/stats';
import { watched } from '../stats/trouble';
import type { Engine, LoadMidiremap, Midiremap } from '../engine/midiremap';

/** The converter module while it loads, once loaded with its engine list, or why it could not load. */
export type Catalog =
  | { status: 'loading' }
  | { status: 'ready'; core: Midiremap; engines: Engine[] }
  | { status: 'error'; error: AppError };

/** Loads the converter module through `load` and lists its engines by name. */
export function useEngineCatalog(
  load: LoadMidiremap,
  onReady: (engines: Engine[], core: Midiremap) => void,
): Catalog {
  const [catalog, setCatalog] = useState<Catalog>({ status: 'loading' });
  const announceReady = useEffectEvent((list: Engine[], core: Midiremap) => onReady(list, core));

  useEffect(() => {
    let cancelled = false;
    const fail = (error: AppError) => {
      if (cancelled) return;
      track('load-failed', { kind: error.kind, detail: errorLine(errorDetail(error) ?? '') });
      setCatalog({ status: 'error', error });
    };
    watched(load(), 'slow-load')
      .then((core) => {
        if (cancelled) return;
        const engines = [...core.engines()].sort((a, b) =>
          a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
        );
        setCatalog({ status: 'ready', core, engines });
        announceReady(engines, core);
      }, (e: unknown) => fail(wasmUnavailable(e)))
      .catch((e: unknown) => fail(toAppError(e)));
    return () => {
      cancelled = true;
    };
  }, [load]);

  return catalog;
}
