import { LOCALES, type Locale } from '../generated/i18n';

/** `items` as one list in the words of `locale`, as English writes `a, b, c`. */
export function listed(locale: Locale, items: string[]): string {
  return new Intl.ListFormat(LOCALES[locale].langTag, { style: 'short', type: 'unit' }).format(items);
}

const MOST_FILES = 10;

/** File names as one list; of a long one the first ten and how many more there are, as `a.mid, b.mid, +40`. */
export function listedFiles(locale: Locale, names: string[]): string {
  const more = names.length - MOST_FILES;
  return listed(locale, more > 0 ? [...names.slice(0, MOST_FILES), `+${more}`] : names);
}
