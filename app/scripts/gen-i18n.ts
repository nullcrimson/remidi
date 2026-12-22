import { FluentParser, Junk, Message, Visitor, type VariableReference } from '@fluent/syntax';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

interface LocaleEntry { code: string; prefix: string; langTag: string; nativeName: string; fonts: string | null }
type Target = { route: string } | { section: string };
interface Structure { routes: Record<string, string>; sections: { key: string; slug: string }[]; nav: Target[]; footer: Target[]; popular: [string, string][] }
interface Sources { locales: LocaleEntry[]; structure: Structure; ftl: string; docs?: Record<string, string[]> }

/** The variables of a message. No kept package types Fluent messages: `fluent-typescript` ended in 2021. */
class Variables extends Visitor {
  readonly names = new Set<string>();

  visitVariableReference({ id }: VariableReference): void {
    this.names.add(id.name);
  }
}

/** Every message id in `ftl` with its variable names, in file order. */
export function argsOf(ftl: string): Record<string, string[]> {
  const resource = new FluentParser({ withSpans: false }).parse(ftl);
  const junk = resource.body.filter((e): e is Junk => e instanceof Junk);
  if (junk.length > 0) throw new Error(`locales/en/app.ftl: ${junk.map((j) => j.annotations.map((a) => a.message).join('; ')).join(' | ')}`);
  return Object.fromEntries(resource.body.filter((e): e is Message => e instanceof Message).map((m) => {
    const variables = new Variables();
    variables.visit(m);
    return [m.id.name, [...variables.names]];
  }));
}

export function parseSources(s: Sources): Sources & { args: Record<string, string[]> } {
  const keys = new Set(s.structure.sections.map((x) => x.key));
  for (const t of [...s.structure.nav, ...s.structure.footer]) {
    if ('section' in t && !keys.has(t.section)) throw new Error(`structure.json: unknown section '${t.section}'`);
    if ('route' in t && !Object.hasOwn(s.structure.routes, t.route)) throw new Error(`structure.json: unknown route '${t.route}'`);
  }
  for (const [code, sections] of Object.entries(s.docs ?? {})) {
    const unknown = sections.find((k) => !keys.has(k));
    if (unknown !== undefined) throw new Error(`docs/${code}.json: unknown section '${unknown}'`);
  }
  return { ...s, args: argsOf(s.ftl) };
}

const union = (xs: string[]) => xs.map((x) => `'${x}'`).join(' | ');

export function generate(s: ReturnType<typeof parseSources>): { ts: string; codes: string; css: string } {
  const ids = Object.keys(s.args);
  const keys = s.structure.sections.map((x) => x.key);
  const header = ids.some((id) => s.args[id].length > 0) ? 'import type { FluentVariable } from \'@fluent/bundle\';\n\n' : '';
  const codes = `export type Locale = ${union(s.locales.map((l) => l.code))};
export const LOCALE_CODES: readonly Locale[] = ${JSON.stringify(s.locales.map((l) => l.code))};
`;
  const ts = `${header}import type { Locale } from './localeCodes.ts';

export { LOCALE_CODES, type Locale } from './localeCodes.ts';
export const LOCALES: Record<Locale, { prefix: string; langTag: string; nativeName: string }> = ${JSON.stringify(Object.fromEntries(s.locales.map(({ code, prefix, langTag, nativeName }) => [code, { prefix, langTag, nativeName }])))};
export function parseLocale(segment: string): Locale | undefined {
  return (Object.keys(LOCALES) as Locale[]).find((l) => LOCALES[l].prefix !== '' && LOCALES[l].prefix === segment);
}

export type SectionKey = ${union(keys)};
export const SECTION_KEYS: readonly SectionKey[] = ${JSON.stringify(keys)};
export const TRANSLATED_SECTIONS: Record<Locale, readonly SectionKey[]> = ${JSON.stringify(Object.fromEntries(s.locales.map((l) => [l.code, s.docs?.[l.code] ?? []])))};
export const SECTION_SLUGS: Record<SectionKey, string> = ${JSON.stringify(Object.fromEntries(s.structure.sections.map((x) => [x.key, x.slug])))};
export type SitePath = \`/\${string}\`;
export type RouteName = ${union(Object.keys(s.structure.routes))};
export const ROUTE_PATHS: Record<RouteName, SitePath> = ${JSON.stringify(s.structure.routes)};
export type NavTarget = { route: RouteName } | { section: SectionKey };
export const NAV: NavTarget[] = ${JSON.stringify(s.structure.nav)};
export const FOOTER: NavTarget[] = ${JSON.stringify(s.structure.footer)};
export const POPULAR: readonly (readonly [string, string])[] = ${JSON.stringify(s.structure.popular)};

export type MessageId = ${union(ids)};
export const MESSAGE_IDS: readonly MessageId[] = ${JSON.stringify(ids)};
export interface ArgsOf {
${ids.map((id) => `  '${id}': { ${s.args[id].map((v) => `${v}: FluentVariable`).join('; ')} };`).join('\n')}
}
export type Message = { [K in MessageId]: { id: K } & (keyof ArgsOf[K] extends never ? { args?: undefined } : { args: ArgsOf[K] }) }[MessageId];
export const SECTION_MESSAGES = {
${keys.map((k) => `  ${k}: { label: 'section-${k}-label', heading: 'section-${k}-heading' },`).join('\n')}
} as const satisfies Record<SectionKey, { label: MessageId; heading: MessageId }>;
`;
  const css = s.locales.filter((l) => l.fonts).map((l) => `:lang(${l.langTag}) {\n  --font-sans: ${l.fonts};\n  --font-display: var(--font-sans);\n  --font-mono: 'IBM Plex Mono', ${l.fonts};\n}\n`).join('');
  return { ts, codes, css };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../..', import.meta.url));
  const read = (p: string) => readFileSync(join(root, p), 'utf8');
  const locales: LocaleEntry[] = JSON.parse(read('locales/locales.json'));
  const out = generate(parseSources({
    locales,
    structure: JSON.parse(read('content/structure.json')),
    ftl: read('locales/en/app.ftl'),
    docs: Object.fromEntries(locales.map((l) => [l.code, Object.keys(JSON.parse(read(`locales/${l.code}/docs.json`)))])),
  }));
  const dir = join(root, 'app/src/generated');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'i18n.ts'), out.ts);
  writeFileSync(join(dir, 'localeCodes.ts'), out.codes);
  writeFileSync(join(dir, 'lang.css'), out.css);
}
