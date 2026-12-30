import { argsOf, generate, parseSources } from '../scripts/gen-i18n';

const ftl = 'plain = Hello\nwith-var = { $count } files from { $name }\n';
const locales = [{ code: 'en', prefix: '', langTag: 'en', nativeName: 'English', fonts: null }];
const structure = {
  routes: { converter: '/', noteMaps: '/engines/' },
  sections: [{ key: 'faq', slug: 'faq' }],
  nav: [{ route: 'converter' }, { section: 'faq' }],
  footer: [{ section: 'faq' }],
  popular: [['ggd_invasion', 'ezdrummer'] as [string, string]],
};

describe('gen-i18n', () => {
  it('lists every message id with its variables', () => {
    expect(argsOf(ftl)).toEqual({ plain: [], 'with-var': ['count', 'name'] });
  });

  const emitted = () => generate(parseSources({ locales, structure, ftl })).ts;

  it('emits the Locale type', () => {
    const { codes } = generate(parseSources({ locales, structure, ftl }));
    expect(codes).toContain(`export type Locale = 'en';`);
  });

  it('emits the SectionKey type', () => {
    const ts = emitted();
    expect(ts).toContain(`export type SectionKey = 'faq';`);
  });

  it('emits the Message type with its variables', () => {
    const ts = emitted();
    expect(ts).toContain(`'with-var': { count: FluentVariable; name: FluentVariable }`);
  });

  it('emits the popular conversions', () => {
    const ts = emitted();
    expect(ts).toContain(`export const POPULAR: readonly (readonly [string, string])[] = [["ggd_invasion","ezdrummer"]];`);
  });

  it('emits the NavTarget list', () => {
    const ts = emitted();
    expect(ts).toContain(`export const NAV: NavTarget[] = [{"route":"converter"},{"section":"faq"}];`);
  });

  it('rejects a nav target naming an unknown section', () => {
    expect(() => parseSources({ locales, structure: { ...structure, footer: [{ section: 'nope' }] }, ftl })).toThrow(/unknown section 'nope'/);
  });

  it('rejects a nav target naming an unknown route', () => {
    expect(() => parseSources({ locales, structure: { ...structure, nav: [{ route: 'nope' }] }, ftl })).toThrow(/unknown route 'nope'/);
  });

  it('rejects an ftl with syntax errors', () => {
    expect(() => parseSources({ locales, structure, ftl: 'broken = { $\n' })).toThrow(/app\.ftl/);
  });

  it('writes :lang rules only for locales with fonts', () => {
    const withFonts = [...locales, { code: 'ja', prefix: 'ja', langTag: 'ja', nativeName: '日本語', fonts: '"Hiragino Sans", "Yu Gothic", "Noto Sans JP", sans-serif' }];
    const { css } = generate(parseSources({ locales: withFonts, structure, ftl }));
    expect(css).toBe(':lang(ja) {\n  --font-sans: "Hiragino Sans", "Yu Gothic", "Noto Sans JP", sans-serif;\n  --font-display: var(--font-sans);\n  --font-mono: \'IBM Plex Mono\', "Hiragino Sans", "Yu Gothic", "Noto Sans JP", sans-serif;\n}\n');
  });

  const withPolish = () => generate(parseSources({
    locales: [...locales, { code: 'pl', prefix: 'pl', langTag: 'pl', nativeName: 'Polski', fonts: null }],
    structure,
    ftl: 'a = x\n',
  }));

  it('lists the locale codes', () => {
    const out = withPolish();
    expect(out.codes).toContain('export const LOCALE_CODES: readonly Locale[] = ["en","pl"];');
  });

  it('keeps the locale table out of the module that lists the codes', () => {
    const out = withPolish();
    expect(out.codes).not.toContain('import');
  });

  it('hands the codes on from the locale table\'s module', () => {
    const out = withPolish();
    expect(out.ts).toContain(`export { LOCALE_CODES, type Locale } from './localeCodes.ts';`);
  });

  it('carries each locale\'s native name', () => {
    const out = withPolish();
    expect(out.ts).toContain('"nativeName":"Polski"');
  });
});
