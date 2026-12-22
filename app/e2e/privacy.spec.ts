import type { Page } from '@playwright/test';
import { ANALYTICS, expect, test } from './fixtures';

async function requested(page: Page, path: string) {
  const analytics: string[] = [];
  const fonts: string[] = [];
  page.on('request', (r) => {
    if (ANALYTICS.test(r.url())) analytics.push(r.url());
    if (r.resourceType() === 'font') fonts.push(r.url());
  });
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  return { analytics: analytics.sort(), fonts };
}

async function setsThePolicy(page: Page, path: string) {
  await page.goto(path);
  const policy = page.locator('meta[http-equiv="Content-Security-Policy"]');
  await expect(policy).toHaveAttribute('content', /default-src 'self'.*font-src 'self'/);
}

async function asksOnlyForAnalytics(page: Page, path: string) {
  expect((await requested(page, path)).analytics).toEqual([
    'https://cloud.umami.is/script.js',
    'https://static.cloudflareinsights.com/beacon.min.js',
  ]);
}

async function drawsWithSpaceGrotesk(page: Page, path: string) {
  const { fonts } = await requested(page, path);
  expect(fonts.length).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.fonts.check('600 16px "Space Grotesk Variable"'))).toBe(true);
}

async function textFontsOf(page: Page, path: string) {
  return (await requested(page, path)).fonts.filter((font) => !/\/ibm-plex-mono-latin-/.test(font));
}

for (const path of ['/', '/engines/', '/ja/']) {
  test(`${path} sets the content security policy`, async ({ page }) => {
    await setsThePolicy(page, path);
  });

  test(`${path} asks no other site for anything but the two analytics scripts`, async ({ page }) => {
    await asksOnlyForAnalytics(page, path);
  });
}

for (const path of ['/', '/engines/']) {
  test(`${path} draws its text with Space Grotesk`, async ({ page }) => {
    await drawsWithSpaceGrotesk(page, path);
  });
}

test('/ja/ loads no font for its text, which the system draws', async ({ page }) => {
  expect(await textFontsOf(page, '/ja/')).toEqual([]);
});

test('a Russian page draws its headings with Plex Sans Cyrillic', async ({ page }) => {
  await page.goto('/ru/faq/');
  await page.evaluate(() => document.fonts.ready);
  const cyrillicPlex = await page.evaluate(() => [...document.fonts].some(
    (f) => f.family.includes('IBM Plex Sans') && /U\+0?400-0?45F/i.test(f.unicodeRange) && f.status === 'loaded',
  ));
  expect(cyrillicPlex).toBe(true);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('h1')!).fontFamily)).toContain('IBM Plex Sans Variable');
});

test('English pages load no Cyrillic or CJK font files', async ({ page }) => {
  const fonts: string[] = [];
  page.on('request', (r) => {
    if (r.resourceType() === 'font') fonts.push(r.url());
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.goto('/faq/');
  await page.waitForLoadState('networkidle');
  expect(fonts.filter((f) => /cyrillic|greek|vietnamese/.test(f))).toEqual([]);
});
