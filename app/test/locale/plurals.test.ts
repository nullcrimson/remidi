import type { Locale } from '../../src/generated/i18n';
import { ENGLISH, loadTranslator } from '../../src/locale/i18n';

const { t } = ENGLISH;

describe('plural wording', () => {
  it('says one override', () => {
    expect(t({ id: 'chip-overrides', args: { count: 1 } })).toBe('1 override');
  });

  it('says several overrides', () => {
    expect(t({ id: 'chip-overrides', args: { count: 3 } })).toBe('3 overrides');
  });

  const summary = (coverage: 'all' | 'some', matched: number, total: number, moved: number) =>
    t({ id: 'summary-matched', args: { coverage, matched, total, moved, source: 'Type Pad', target: 'General MIDI' } });

  it('says every drum of several has a match and how many move', () => {
    expect(summary('all', 16, 16, 7)).toBe('All 16 Type Pad drums have a match in General MIDI; 7 move to new notes');
  });

  it('says the one drum has a match', () => {
    expect(summary('all', 1, 1, 1)).toBe('The Type Pad drum has a match in General MIDI; 1 moves to a new note');
  });

  it('says how many of several drums have a match', () => {
    expect(summary('some', 12, 16, 0)).toBe('12 of 16 Type Pad drums have a match in General MIDI; none move to a new note');
  });
});

describe('match count in other languages', () => {
  const ALL_16 = { coverage: 'all', matched: 16, total: 16, moved: 7, source: 'Type Pad 808 Classic', target: 'General MIDI' };
  const summary = async (locale: Locale, args: typeof ALL_16) =>
    (await loadTranslator(locale)).t({ id: 'summary-matched', args });

  it('says in Chinese that all 16 have a match and 7 change notes', async () => {
    expect(await summary('zh', ALL_16)).toBe('Type Pad 808 Classic 的 16 个鼓件均在 General MIDI 中有对应鼓件，其中 7 个更换了音符');
  });

  it('agrees the Russian noun and verb with each count', async () => {
    expect(await summary('ru', ALL_16)).toBe('Все 16 инструментов Type Pad 808 Classic есть в General MIDI; 7 переходят на новые ноты');
    expect(await summary('ru', { ...ALL_16, matched: 21, total: 21, moved: 21 })).toBe('Все 21 инструмент Type Pad 808 Classic есть в General MIDI; 21 переходит на новую ноту');
  });

  it('agrees the Polish verb with each count', async () => {
    expect(await summary('pl', ALL_16)).toBe('Każdy z 16 instrumentów Type Pad 808 Classic ma odpowiednik w General MIDI; 7 przechodzi na nowe nuty');
    expect(await summary('pl', { ...ALL_16, coverage: 'some', matched: 12, moved: 3 })).toBe('W General MIDI jest odpowiednik dla 12 z 16 instrumentów Type Pad 808 Classic; 3 przechodzą na nowe nuty');
  });
});
