import { send, type AppEvent, type StatArgs } from './umami';

/** The longest string Umami keeps in a property; it cuts longer ones. */
const STRING_PROP_CHARS = 500;

/** `items` joined by `separator`, stopping before the first item that would take it past `limit`, measured by `size`. */
export function wholeItems(
  items: readonly string[],
  separator: string,
  limit: number,
  size: (text: string) => number = (text) => text.length,
): string {
  let kept = '';
  for (const item of items) {
    const next = kept === '' ? item : `${kept}${separator}${item}`;
    if (size(next) > limit) break;
    kept = next;
  }
  return kept;
}

/** A list as one event property: its items joined by commas, cut at whole items to what Umami keeps. */
export function listProp(items: readonly string[]): string {
  return wholeItems(items, ',', STRING_PROP_CHARS);
}

/** Counts `event` of the app in Umami. */
export const track: <E extends AppEvent>(event: E, ...props: StatArgs<E>) => void = send;
