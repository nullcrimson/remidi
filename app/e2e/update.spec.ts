import type { Page } from '@playwright/test';
import { addFiles, expect, kick, test } from './fixtures';
import { engineCard, pickLanguage } from './steps';

const OTHER = '/assets/index-0ther000.js';
const SENT = 'e2e-update-sent';

/** Answers every look at `version.json` with `build`, as a newer deploy would. */
async function publishes(page: Page, build: string) {
  await page.route('**/version.json', (r) => r.fulfill({ json: { build } }));
}

/** Records every event the page sends, kept across reloads of the tab. */
async function recordEvents(page: Page) {
  await page.addInitScript((key) => {
    Object.defineProperty(window, 'umami', {
      value: {
        track: (name: string, props?: unknown) => {
          const sent = JSON.parse(sessionStorage.getItem(key) ?? '[]') as unknown[];
          sessionStorage.setItem(key, JSON.stringify([...sent, [name, props]]));
        },
      },
    });
  }, SENT);
}

async function sent(page: Page, event: string): Promise<unknown[]> {
  const all = JSON.parse((await page.evaluate((key) => sessionStorage.getItem(key), SENT)) ?? '[]') as [string, unknown][];
  return all.filter(([name]) => name === event).map(([, props]) => props);
}

const notice = (page: Page) => page.getByRole('status', { name: 'New version' });

test.beforeEach(async ({ page }) => {
  await recordEvents(page);
});

test('a fresh page of this build reads the real version.json and shows nothing', async ({ page }) => {
  const look = page.waitForResponse('**/version.json');
  await page.goto('/');
  expect((await look).status()).toBe(200);
  await expect(engineCard(page, 'FROM')).toBeVisible();
  await expect(notice(page)).toHaveCount(0);
  expect(await sent(page, 'update-check-failed')).toEqual([]);
});

test('a page told of another build shows the notice, and Reload brings back a page that says it stayed the same', async ({ page }) => {
  await publishes(page, OTHER);
  await page.goto('/');
  await expect(notice(page)).toContainText('A new version of Drumverter is out.');
  await expect.poll(() => sent(page, 'update-shown')).toEqual([{ age: 'minute', failed: false, files: false }]);
  await Promise.all([page.waitForEvent('load'), notice(page).getByRole('button', { name: 'Reload' }).click()]);
  expect(await sent(page, 'update-reloaded')).toEqual([{ age: 'minute', failed: false, files: false, noted: true }]);
  const tag = await page.locator('script[data-website-id]').getAttribute('data-tag');
  await expect.poll(() => sent(page, 'update-applied')).toEqual([{ from: tag, result: 'same' }]);
});

test('a page loaded by a reload that expected this very build says it landed', async ({ page }) => {
  const own = (await (await page.request.get('/version.json')).json()) as { build: string };
  await page.addInitScript((to) => {
    if (sessionStorage.getItem('e2e-seeded') !== null) return;
    sessionStorage.setItem('e2e-seeded', '1');
    sessionStorage.setItem('midiremap:update', JSON.stringify({ was: '/assets/index-older00.js', to, from: 'abc1234' }));
  }, own.build);
  await page.goto('/');
  await expect.poll(() => sent(page, 'update-applied')).toEqual([{ from: 'abc1234', result: 'landed' }]);
  await expect(notice(page)).toHaveCount(0);
});

test('a tab that stays open learns of a newer build 30 minutes later', async ({ page }) => {
  await page.clock.install();
  const first = page.waitForResponse('**/version.json');
  await page.goto('/');
  await first;
  await expect(notice(page)).toHaveCount(0);
  await publishes(page, OTHER);
  const second = page.waitForRequest('**/version.json');
  await page.clock.fastForward('30:00');
  await second;
  await expect(notice(page)).toBeVisible();
});

test('closing the notice keeps the added file', async ({ page }) => {
  await publishes(page, OTHER);
  await page.goto('/');
  await addFiles(page, kick('groove.mid'));
  await notice(page).getByRole('button', { name: 'Close' }).click();
  await expect(notice(page)).toHaveCount(0);
  await expect(page.getByText('groove.mid')).toBeVisible();
});

test('a version.json that is not there shows nothing and is counted once', async ({ page, pageErrors }) => {
  await page.route('**/version.json', (r) => r.fulfill({ status: 404, body: '' }));
  await page.goto('/');
  await expect.poll(() => sent(page, 'update-check-failed')).toEqual([{ why: 'status' }]);
  await expect(notice(page)).toHaveCount(0);
  expect(pageErrors.every((e) => /404|version\.json/.test(e))).toBe(true);
  pageErrors.length = 0;
});

test('a converter file the newer deploy removed brings the firmer notice over the load failure', async ({ page, pageErrors }) => {
  await publishes(page, OTHER);
  await page.route(/\.wasm$/, (r) => r.abort());
  await page.goto('/');
  await expect(notice(page)).toContainText('This tab runs an older version of Drumverter, and a part it needs is gone. Reload to continue.');
  await expect.poll(() => sent(page, 'update-shown')).toContainEqual({ age: 'minute', failed: true, files: false });
  pageErrors.length = 0;
});

test('a language file the newer deploy removed brings the firmer notice', async ({ page, pageErrors }) => {
  await page.goto('/');
  await expect(engineCard(page, 'FROM')).toBeVisible();
  await publishes(page, OTHER);
  await page.route(/locale-pl-[\w-]+\.js$/, (r) => r.abort());
  await pickLanguage(page, 'Polski');
  await expect(notice(page)).toContainText('This tab runs an older version of Drumverter');
  pageErrors.length = 0;
});

test('on a phone the notice and its buttons fit the screen in every language @phone', async ({ page }) => {
  await publishes(page, OTHER);
  const width = page.viewportSize()!.width;
  for (const path of ['/', '/de/', '/ru/', '/pl/', '/es/', '/fr/', '/it/', '/pt/', '/zh/', '/ja/', '/ko/']) {
    await page.goto(path);
    const shown = page.locator('.toast-note');
    await expect(shown).toBeVisible();
    for (const box of [await shown.boundingBox(), ...(await Promise.all((await shown.getByRole('button').all()).map((b) => b.boundingBox())))]) {
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    }
  }
});
