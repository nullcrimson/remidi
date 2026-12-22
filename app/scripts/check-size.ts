import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { latinFont } from './latinFonts.ts';
import type { PageScript, SiteManifest } from './siteManifest.ts';

/**
 * Bytes a visitor downloads, per kind: code gzipped, fonts as served (woff2 is already
 * compressed). Fonts count the latin files only: the subsets English pages load. `locale` is
 * the largest locale chunk: a visitor loads one language's messages, never all of them.
 * `page` is the script a static page loads: what the build lists for it in `site.json`, which
 * `js` counts too, and the list filter. `size-limit` cannot budget the largest of several files.
 */
export const BUDGETS = {
  wasm: 285_000,
  js: 172_100,
  css: 14_500,
  fonts: 108_000,
  locale: 12_000,
  page: 3_350,
} as const;

type Kind = keyof typeof BUDGETS;
type FileKind = Exclude<Kind, 'page'>;

const FILTER = '/filter.js';

const gzipped = (bytes: Uint8Array): number => gzipSync(bytes, { level: 9 }).length;

/** Gzipped bytes of what a static page loads: its script, the chunks that script imports, and the list filter. */
export function pageBytes({ src, preload }: PageScript, read: (address: string) => Uint8Array): number {
  return [src, ...preload, FILTER].reduce((sum, address) => sum + gzipped(read(address)), 0);
}

export function kindOf(name: string): FileKind | undefined {
  if (name.endsWith('.wasm')) return 'wasm';
  if (/^locale-.+\.js$/.test(name)) return 'locale';
  if (name.endsWith('.js')) return 'js';
  if (name.endsWith('.css')) return 'css';
  if (latinFont(name)) return 'fonts';
  return undefined;
}

export function totals(assets: { name: string; bytes: Uint8Array }[]): Record<FileKind, number> {
  const sum: Record<FileKind, number> = { wasm: 0, js: 0, css: 0, fonts: 0, locale: 0 };
  for (const { name, bytes } of assets) {
    const kind = kindOf(name);
    if (!kind) continue;
    const size = kind === 'fonts' ? bytes.length : gzipped(bytes);
    sum[kind] = kind === 'locale' ? Math.max(sum.locale, size) : sum[kind] + size;
  }
  return sum;
}

export function overBudget(sizes: Record<Kind, number>): string[] {
  return (Object.keys(BUDGETS) as Kind[])
    .filter((kind) => sizes[kind] > BUDGETS[kind])
    .map((kind) => `${kind}: ${sizes[kind]} B > budget ${BUDGETS[kind]} B`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = fileURLToPath(new URL('../dist', import.meta.url));
  const read = (address: string) => readFileSync(join(dist, address));
  const { pageScript } = JSON.parse(read('site.json').toString()) as SiteManifest;
  const sizes = {
    ...totals(readdirSync(join(dist, 'assets')).map((name) => ({ name, bytes: read(`assets/${name}`) }))),
    page: pageBytes(pageScript, read),
  };
  for (const kind of Object.keys(BUDGETS) as Kind[]) {
    console.log(`${kind.padEnd(6)} ${String(sizes[kind]).padStart(7)} B of ${BUDGETS[kind]} B${kind === 'locale' ? ' (largest file)' : ''}`);
  }
  const over = overBudget(sizes);
  if (over.length > 0) {
    console.error(`Over budget:\n${over.join('\n')}`);
    process.exit(1);
  }
}
