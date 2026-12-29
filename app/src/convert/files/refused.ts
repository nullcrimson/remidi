import { track } from '../../stats/stats';
import type { StatEvents } from '../../stats/umami';

type Refused = StatEvents['files-refused'];

/** The file types people bring that the converter does not take, by their extension. */
const KINDS: readonly [Refused['kind'], RegExp][] = [
  ['guitar-pro', /\.(gp|gp[3-8x]|gtp|ptb|tg)$/i],
  ['archive', /\.(zip|rar|7z|gz|tar)$/i],
  ['audio', /\.(wav|mp3|flac|ogg|aiff?|m4a|wma)$/i],
  ['daw-project', /\.(rpp|flp|als|alc|cpr|npr|ptx|logicx|song|band|aup3?|cwp|reason)$/i],
  ['no-extension', /^[^.]*$/],
];

const kindOf = (name: string): Refused['kind'] => KINDS.find(([, names]) => names.test(name))?.[0] ?? 'other';

/** How many files, in the bands an event names. */
export const fileBand = (count: number): Refused['files'] => (count === 1 ? 'one' : count <= 20 ? 'few' : 'many');

/** Counts what a pick or drop brought that is not taken, once for each kind: `skipped` for its type, `unreadable` by the browser. */
export function countRefused(skipped: string[], unreadable: number): void {
  const counts = new Map<Refused['kind'], number>();
  for (const kind of skipped.map(kindOf)) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  if (unreadable > 0) counts.set('unreadable', unreadable);
  for (const [kind, count] of counts) track('files-refused', { kind, files: fileBand(count) });
}
