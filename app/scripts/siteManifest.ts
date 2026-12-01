import { latinFont } from './latinFonts.ts';

/** A third-party `<script defer>` every page loads: its address and its other attributes. */
export interface AnalyticsScript {
  src: string;
  attrs: Readonly<Record<string, string>>;
}

/** The address of the Umami script that counts visits and events. */
export const STATS_SCRIPT = 'https://cloud.umami.is/script.js';

/** How much of the build's commit the events are tagged with. */
const SHORT_SHA_CHARS = 7;

/** The Umami script's attributes besides its site and domain: web vitals on, and the build's short commit as the events' tag when there is one. */
export function statsAttrs(sha: string | undefined): Record<string, string> {
  return sha ? { 'data-performance': 'true', 'data-tag': sha.slice(0, SHORT_SHA_CHARS) } : { 'data-performance': 'true' };
}

/** The script the static pages load: its address and the chunks it imports, to preload. */
export interface PageScript {
  src: string;
  preload: readonly string[];
}

/** What the build writes to `site.json` for the static site generator. */
export interface SiteManifest {
  stylesheet: string;
  contentSecurityPolicy: string;
  analytics: readonly AnalyticsScript[];
  pageScript: PageScript;
  fontPreloads: readonly string[];
}

/** The part of an emitted chunk the manifest reads. */
export interface EmittedChunk {
  fileName: string;
  name: string;
  isEntry: boolean;
  imports: readonly string[];
}

/** The page's one stylesheet, by its address; any other count means the build changed shape. */
export function stylesheetOf(files: readonly string[]): string {
  const sheets = files.filter((file) => file.endsWith('.css'));
  const [sheet, ...others] = sheets;
  if (sheet === undefined || others.length > 0) {
    throw new Error(`expected exactly one stylesheet in the bundle, found ${sheets.length}`);
  }
  return `/${sheet}`;
}

function fontPreloadsOf(files: readonly string[]): string[] {
  const fonts = files.filter((file) => latinFont(file)?.weight === 'variable').sort();
  if (fonts.length === 0) throw new Error('expected the latin text fonts in the bundle, found 0');
  return fonts.map((file) => `/${file}`);
}

/** The entry chunk named `entry`; a bundle without it is a fault of the build. */
export function entryChunk(chunks: readonly EmittedChunk[], entry: string): EmittedChunk {
  const script = chunks.find((chunk) => chunk.isEntry && chunk.name === entry);
  if (script === undefined) throw new Error(`expected an entry chunk named ${entry} in the bundle`);
  return script;
}

/** The address a page loads `chunk` from. */
export function chunkAddress(chunk: EmittedChunk): string {
  return `/${chunk.fileName}`;
}

/** The entry named `entry` and every chunk it imports statically, directly or through another chunk. */
export function pageScriptOf(chunks: readonly EmittedChunk[], entry: string): PageScript {
  const byFile = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  const script = entryChunk(chunks, entry);
  const preload: string[] = [];
  const pending = [...script.imports];
  for (let file = pending.shift(); file !== undefined; file = pending.shift()) {
    if (preload.includes(file)) continue;
    const imported = byFile.get(file);
    if (imported === undefined) throw new Error(`expected ${file}, imported by the ${entry} entry, to be an emitted chunk`);
    preload.push(file);
    pending.push(...imported.imports);
  }
  return { src: chunkAddress(script), preload: preload.map((file) => `/${file}`) };
}

/** The `site.json` content for a bundle of emitted `files` and `chunks`. */
export function siteManifest(
  files: readonly string[],
  chunks: readonly EmittedChunk[],
  pagesEntry: string,
  contentSecurityPolicy: string,
  analytics: readonly AnalyticsScript[],
): SiteManifest {
  return {
    stylesheet: stylesheetOf(files),
    contentSecurityPolicy,
    analytics,
    pageScript: pageScriptOf(chunks, pagesEntry),
    fontPreloads: fontPreloadsOf(files),
  };
}
