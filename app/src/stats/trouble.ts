import { thrownFrames } from './crash';
import { track } from './stats';
import type { StatEvents } from './umami';

type Trouble = StatEvents['trouble-met']['what'];

/** How long work may take before it counts as slow. */
const SLOW_MS = 10_000;

const met = new Set<Trouble>();

/** Counts something that went wrong without the visitor being told, once a page for each kind. */
export function meet(what: Trouble, at?: string): void {
  if (met.has(what)) return;
  met.add(what);
  track('trouble-met', at === undefined ? { what } : { what, at });
}

/** `work`, counted as `what` when it takes longer than `SLOW_MS`. */
export function watched<T>(work: Promise<T>, what: Trouble): Promise<T> {
  const timer = setTimeout(() => meet(what), SLOW_MS);
  return work.finally(() => clearTimeout(timer));
}

/** The place in the app's own files that `error` was thrown from: file, line and column, nothing of its message. */
function ownPlace(error: unknown): string | undefined {
  const assets = `${location.origin}/assets/`;
  try {
    for (const { file, lineNumber, column } of thrownFrames(error)) {
      const name = file?.startsWith(assets) ? file.slice(assets.length) : '';
      if (/^[\w.-]+\.js$/.test(name) && lineNumber !== null && column !== null) return `${name}:${lineNumber}:${column}`;
    }
  } catch {
    // A thrown value can throw again when it is read.
  }
  return undefined;
}

/**
 * Counts the errors nothing caught. One thrown outside the app's own files, as by an extension, is
 * not counted; a rejection that is no `Error` has no place to name.
 */
export function watchUnhandled(): void {
  window.addEventListener('error', (e) => {
    const at = ownPlace(e.error);
    if (at !== undefined) meet('unhandled', at);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const at = ownPlace(e.reason);
    if (at !== undefined || !(e.reason instanceof Error)) meet('unhandled', at);
  });
}
