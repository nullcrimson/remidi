import {
  changedUrls,
  datePages,
  hashPages,
  liveOrUnchanged,
  pageFile,
  parseDay,
  parseLive,
  payload,
  siteOrigin,
  sitemapUrls,
  withLastmod,
} from '../scripts/indexnow';

const page = (css: string, body: string) =>
  `<link rel="stylesheet" href="/assets/index-${css}.css"><script src="/assets/index-${css}.js"></script>${body}`;

describe('IndexNow for changed pages only', () => {
  it('reads the sitemap', () => {
    const xml = '<urlset><url><loc>https://drumverter.com/</loc></url><url><loc>https://drumverter.com/faq/</loc></url></urlset>';
    expect(sitemapUrls(xml)).toEqual(['https://drumverter.com/', 'https://drumverter.com/faq/']);
  });

  it('finds each URL page on disk', () => {
    expect(pageFile('https://drumverter.com/')).toBe('index.html');
    expect(pageFile('https://drumverter.com/engines/bfd3/')).toBe('engines/bfd3/index.html');
  });

  it('ignores rebuilt asset names but not content', () => {
    const files: Record<string, string> = {
      'index.html': page('A1', 'home'),
      'faq/index.html': page('A1', 'faq'),
    };
    const urls = ['https://drumverter.com/', 'https://drumverter.com/faq/'];
    const before = hashPages(urls, (f) => files[f]);

    files['index.html'] = page('B2', 'home');
    files['faq/index.html'] = page('B2', 'faq, updated');
    const live = datePages(before, undefined, parseDay('2026-09-01'));
    expect(changedUrls(hashPages(urls, (f) => files[f]), live)).toEqual(['https://drumverter.com/faq/']);
  });

  it('hashes a page the same whatever attributes its stats script carries', () => {
    const url = 'https://drumverter.com/';
    const hash = (html: string) => hashPages([url], () => html)[url];
    const vite = '<script defer src="https://cloud.umami.is/script.js" data-website-id="w" data-domains="d" data-tag="abc1234"></script>';
    const askama = '<script defer src="https://cloud.umami.is/script.js" data-domains="d" data-performance="true" data-tag="def5678" data-website-id="w"></script>';
    expect(hash(`home${vite}`)).toBe(hash(`home${askama}`));
    expect(hash(`faq${vite}`)).not.toBe(hash(`home${vite}`));
  });

  it('submits new pages', () => {
    const now = { 'https://drumverter.com/': 'a', 'https://drumverter.com/new/': 'b' };
    expect(changedUrls(now, { 'https://drumverter.com/': { hash: 'a' } })).toEqual(['https://drumverter.com/new/']);
  });

  it('submits every page when nothing is live yet', () => {
    const now = { 'https://drumverter.com/': 'a', 'https://drumverter.com/new/': 'b' };
    expect(changedUrls(now, undefined)).toEqual(Object.keys(now));
  });

  it('takes the site origin from the sitemap URLs', () => {
    expect(siteOrigin(['https://drumverter.com/', 'https://drumverter.com/faq/'])).toBe('https://drumverter.com');
  });

  it('refuses a sitemap whose URLs are on two origins', () => {
    expect(() => siteOrigin(['https://drumverter.com/', 'https://example.org/faq/'])).toThrow('2 origins');
  });

  it('refuses a sitemap with no URL', () => {
    expect(() => siteOrigin([])).toThrow('0 origins');
  });

  it('builds the IndexNow request body', () => {
    expect(payload('https://drumverter.com', ['https://drumverter.com/faq/'])).toEqual({
      host: 'drumverter.com',
      key: 'b70482caafc9bdd6b2cc45b7fd07ddae',
      keyLocation: 'https://drumverter.com/b70482caafc9bdd6b2cc45b7fd07ddae.txt',
      urlList: ['https://drumverter.com/faq/'],
    });
  });
});

describe('sitemap lastmod', () => {
  const home = 'https://drumverter.com/';
  const faq = 'https://drumverter.com/faq/';
  const added = 'https://drumverter.com/new/';
  const sep1 = parseDay('2026-09-01');
  const sep2 = parseDay('2026-09-02');
  const today = parseDay('2026-09-28');

  it('keeps the live date of an unchanged page', () => {
    const live = { [home]: { hash: 'a', lastmod: sep1 } };
    expect(datePages({ [home]: 'a' }, live, today)).toEqual({ [home]: { hash: 'a', lastmod: '2026-09-01' } });
  });

  it('dates a changed page today', () => {
    const live = { [faq]: { hash: 'b', lastmod: sep2 } };
    expect(datePages({ [faq]: 'B' }, live, today)).toEqual({ [faq]: { hash: 'B', lastmod: '2026-09-28' } });
  });

  it('dates a new page today', () => {
    const live = { [home]: { hash: 'a', lastmod: sep1 } };
    expect(datePages({ [added]: 'c' }, live, today)).toEqual({ [added]: { hash: 'c', lastmod: '2026-09-28' } });
  });

  it('leaves an unchanged page without a date when its live entry has none', () => {
    expect(datePages({ [home]: 'a' }, { [home]: { hash: 'a' } }, today)).toEqual({ [home]: { hash: 'a' } });
  });

  it('reads a published entry with its date', () => {
    expect(parseLive({ [home]: { hash: 'a', lastmod: '2026-09-01' } })).toEqual({
      [home]: { hash: 'a', lastmod: '2026-09-01' },
    });
  });

  it('reads a published entry without a date', () => {
    expect(parseLive({ [home]: { hash: 'a' } })).toEqual({ [home]: { hash: 'a' } });
  });

  it('refuses a published date that is not a day', () => {
    expect(() => parseLive({ [home]: { hash: 'a', lastmod: '</lastmod><loc>x' } })).toThrow(
      "'</lastmod><loc>x' is not a day (YYYY-MM-DD)",
    );
  });

  it('refuses a published entry without a hash', () => {
    expect(() => parseLive({ [home]: { lastmod: '2026-09-01' } })).toThrow(
      `page-hashes.json: the entry for ${home} is not { hash, lastmod? }`,
    );
  });

  it('refuses a published entry that is not an object', () => {
    expect(() => parseLive({ [faq]: 'b' })).toThrow(`page-hashes.json: the entry for ${faq} is not { hash, lastmod? }`);
  });

  it('refuses a published file that is not an object of pages', () => {
    expect(() => parseLive(['a'])).toThrow('page-hashes.json is not an object of pages');
  });

  it('finds changed pages against a live file with dates', () => {
    const live = { [home]: { hash: 'a', lastmod: sep1 } };
    expect(changedUrls({ [home]: 'a', [added]: 'c' }, live)).toEqual([added]);
  });

  it('dates every page today when nothing is live yet', () => {
    expect(datePages({ [home]: 'a' }, undefined, today)).toEqual({ [home]: { hash: 'a', lastmod: '2026-09-28' } });
  });

  it('adds a lastmod after the loc of each dated URL only', () => {
    const xml = `<urlset>\n  <url><loc>${home}</loc></url>\n  <url><loc>${faq}</loc></url>\n</urlset>\n`;
    expect(withLastmod(xml, { [home]: { hash: 'a', lastmod: sep1 }, [faq]: { hash: 'b' } })).toBe(
      `<urlset>\n  <url><loc>${home}</loc><lastmod>2026-09-01</lastmod></url>\n  <url><loc>${faq}</loc></url>\n</urlset>\n`,
    );
  });

  it('leaves the URL list readable after dates are added', () => {
    const xml = `<urlset><url><loc>${home}</loc></url><url><loc>${faq}</loc></url></urlset>`;
    const dated = withLastmod(xml, { [home]: { hash: 'a', lastmod: sep1 }, [faq]: { hash: 'b', lastmod: sep2 } });
    expect(sitemapUrls(dated)).toEqual([home, faq]);
  });
});

describe('a live site that cannot be read', () => {
  const home = 'https://drumverter.com/';
  const now = { [home]: 'a' };
  const down: Parameters<typeof liveOrUnchanged>[1] = () => Promise.reject(new Error('page-hashes.json: HTTP 503'));

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is asked again before the deploy goes on without it', async () => {
    const live = { [home]: { hash: 'b', lastmod: parseDay('2026-09-01') } };
    const read = vi.fn(down).mockRejectedValueOnce(new Error('HTTP 503')).mockResolvedValueOnce(live);
    expect(await liveOrUnchanged(now, read, [0, 0])).toEqual(live);
    expect(console.log).not.toHaveBeenCalled();
  });

  it('does not stop the deploy, which submits no page and dates none', async () => {
    const read = vi.fn(down);
    const live = await liveOrUnchanged(now, read, [0, 0]);
    expect(read).toHaveBeenCalledTimes(3);
    expect(changedUrls(now, live)).toEqual([]);
    expect(datePages(now, live, parseDay('2026-09-28'))).toEqual({ [home]: { hash: 'a' } });
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('::warning::'));
  });
});
