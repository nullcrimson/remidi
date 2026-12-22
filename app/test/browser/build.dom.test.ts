import { describe, expect, it } from 'vitest';
import { buildTag, pageBuild } from '../../src/browser/build';

const page = (body: string) => new DOMParser().parseFromString(`<!doctype html><html><head><base href="https://drumverter.com/pl/"></head><body>${body}</body></html>`, 'text/html');

describe('pageBuild', () => {
  it('is the address of the module script under the assets', () => {
    expect(pageBuild(page('<script type="module" crossorigin src="/assets/index-AbC123.js"></script>'))).toBe('/assets/index-AbC123.js');
  });

  it('leaves the origin out of a full address', () => {
    expect(pageBuild(page('<script type="module" src="https://drumverter.com/assets/index-AbC123.js"></script>'))).toBe('/assets/index-AbC123.js');
  });

  it('is nothing on the dev server, whose script is a source file', () => {
    expect(pageBuild(page('<script type="module" src="/src/main.tsx"></script>'))).toBeNull();
  });

  it('is nothing on a page with no module script', () => {
    expect(pageBuild(page('<script defer src="/assets/plain-1.js"></script>'))).toBeNull();
  });
});

describe('buildTag', () => {
  const stats = (attrs: Record<string, string>) => {
    const script = document.createElement('script');
    for (const [name, value] of Object.entries(attrs)) script.setAttribute(name, value);
    document.head.append(script);
    return script;
  };

  it('reads the short commit the stats script is tagged with', () => {
    const script = stats({ 'data-website-id': 'x', 'data-tag': 'a627bac' });
    expect(buildTag()).toBe('a627bac');
    script.remove();
  });

  it('is null when the stats script carries no tag or is absent', () => {
    expect(buildTag()).toBeNull();
    const script = stats({ 'data-website-id': 'x' });
    expect(buildTag()).toBeNull();
    script.remove();
  });
});
