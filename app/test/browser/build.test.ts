import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildOf, builtEntry, publishedBuild, versionFile } from '../../src/browser/build';

const ENTRY = '/assets/index-AbC123.js';

afterEach(() => vi.unstubAllGlobals());

describe('builtEntry', () => {
  it('names the build by its entry script under the assets', () => {
    expect(builtEntry(ENTRY)).toBe(ENTRY);
  });

  it('refuses an entry outside the assets', () => {
    expect(() => builtEntry('/src/main.tsx')).toThrow();
  });
});

describe('buildOf', () => {
  it('names the build of a script under the assets', () => {
    expect(buildOf(ENTRY)).toBe(ENTRY);
  });

  it('names no build for anything else', () => {
    expect(buildOf('status')).toBeNull();
    expect(buildOf(7)).toBeNull();
    expect(buildOf(null)).toBeNull();
  });
});

describe('publishedBuild', () => {
  const answers = (response: Response | Error) => {
    const fetched = vi.fn<typeof fetch>(() => (response instanceof Error ? Promise.reject(response) : Promise.resolve(response)));
    vi.stubGlobal('fetch', fetched);
    return fetched;
  };

  it('reads back the build its version file was written for', async () => {
    answers(new Response(versionFile(builtEntry(ENTRY))));
    expect(await publishedBuild()).toEqual({ build: ENTRY });
  });

  it('asks for /version.json past the browser cache', async () => {
    const fetched = answers(new Response(versionFile(builtEntry(ENTRY))));
    await publishedBuild();
    expect(fetched).toHaveBeenCalledWith('/version.json', { cache: 'no-store' });
  });

  it('calls no answer a network failure', async () => {
    answers(new TypeError('Failed to fetch'));
    expect(await publishedBuild()).toEqual({ unreadable: 'network' });
  });

  it('calls a missing file a status failure', async () => {
    answers(new Response('not found', { status: 404 }));
    expect(await publishedBuild()).toEqual({ unreadable: 'status' });
  });

  it('calls a file that is not JSON a format failure', async () => {
    answers(new Response('<!doctype html>'));
    expect(await publishedBuild()).toEqual({ unreadable: 'format' });
  });

  it('calls a file that names no build a format failure', async () => {
    answers(Response.json({ version: 1 }));
    expect(await publishedBuild()).toEqual({ unreadable: 'format' });
    answers(Response.json({ build: 'status' }));
    expect(await publishedBuild()).toEqual({ unreadable: 'format' });
  });
});
