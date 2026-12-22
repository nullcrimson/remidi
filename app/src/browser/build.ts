/**
 * The app build a page runs, named by the address of its entry script: the same for the same
 * app files, another whenever one of them changes.
 */
export type Build = string & { readonly __brand: 'Build' };

/** The build the page is, as the stats script's tag names it (its short commit), or null when the script carries none. */
export function buildTag(): string | null {
  return document.querySelector<HTMLScriptElement>('script[data-website-id]')?.dataset.tag ?? null;
}

/** The file every build publishes its name in, beside the pages. */
export const VERSION_FILE = 'version.json';

const ASSETS = '/assets/';

/** The build `value` names; null unless it is the address of a script under the assets. */
export function buildOf(value: unknown): Build | null {
  return typeof value === 'string' && value.startsWith(ASSETS) ? (value as Build) : null;
}

/** The build whose entry script the bundle emitted at `address`; an address outside the assets is a fault of the build. */
export function builtEntry(address: string): Build {
  const build = buildOf(address);
  if (build === null) throw new Error(`expected the entry script under ${ASSETS}, found ${address}`);
  return build;
}

/** The build `page` runs, read from its module script; null on a page no build made. */
export function pageBuild(page: Document): Build | null {
  const src = page.querySelector('script[type="module"][src]')?.getAttribute('src');
  return src == null ? null : buildOf(new URL(src, page.baseURI).pathname);
}

/** The text of the version file of `build`. */
export function versionFile(build: Build): string {
  return JSON.stringify({ build });
}

/** Why the version file could not be read: no answer, an answer that is not a success, or one that is no version file. */
export type Unreadable = 'network' | 'status' | 'format';

/** What a look at the version file found. */
export type Published = { build: Build } | { unreadable: Unreadable };

function publishedIn(file: unknown): Published {
  const build = typeof file === 'object' && file !== null && 'build' in file ? buildOf(file.build) : null;
  return build === null ? { unreadable: 'format' } : { build };
}

/** Looks at the published version file, past the browser's cache. */
export async function publishedBuild(): Promise<Published> {
  let response: Response;
  try {
    response = await fetch(`/${VERSION_FILE}`, { cache: 'no-store' });
  } catch {
    return { unreadable: 'network' };
  }
  if (!response.ok) return { unreadable: 'status' };
  try {
    return publishedIn(await response.json());
  } catch {
    return { unreadable: 'format' };
  }
}
