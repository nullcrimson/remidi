import type { Canon, Plays } from '../../engine/midiremap';
import type { Translate } from '../../locale/i18n';

const SHOWN_DRUMS = 3;

/** The drums a part plays most as one line, then how many more, or `null` when the source knows none of its notes. */
export function drumsLine(plays: Plays, labelOf: (canon: Canon) => string, t: Translate): string | null {
  if (plays.drums.length === 0) return null;
  const shown = plays.drums.slice(0, SHOWN_DRUMS).map((d) => labelOf(d.canon));
  const more = plays.drums.length - shown.length;
  return [...shown, ...(more > 0 ? [t({ id: 'parts-more', args: { count: more } })] : [])].join(' · ');
}
