import { addFiles, DRUMS, expect, midFile, openPair, test } from './fixtures';
import { messages } from './messages';
import { openEditor, openLanguageMenu, openSettings, pickLanguage } from './steps';

test('/pl/ renders Polish with lang="pl"', async ({ page }) => {
  await page.goto('/pl/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  await expect(page.locator('header').getByRole('link', { name: 'Konwerter' })).toBeVisible();
});

test('the language menu lists every language in its own name', async ({ page }) => {
  await page.goto('/');
  await openLanguageMenu(page);
  await expect(page.locator('#language-menu').getByRole('link')).toHaveText(
    ['English', 'Español', 'Português', 'Deutsch', '日本語', 'Français', 'Русский', 'Polski', 'Italiano', '中文', '한국어'],
  );
});

test.describe('a short screen', () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test('reaches the last language in the menu', async ({ page }) => {
    await page.goto('/faq/');
    await pickLanguage(page, '한국어');
    await expect(page).toHaveURL(/\/ko\/faq\/$/);
  });
});

test('a language chosen in the note editor stays once the editor is closed, and Back does not open it again', async ({ page }) => {
  await openPair(page);
  await openEditor(page);
  await pickLanguage(page, 'Polski');
  const m = messages('pl');
  await page.getByRole('button', { name: m('edit-back') }).click();
  await expect(page.getByRole('button', { name: m('summary-edit') })).toBeVisible();
  await expect(page).toHaveURL(/\/pl\/$/);

  await page.goBack();
  await expect(page.getByRole('button', { name: 'Edit individual notes' })).toBeVisible();
});

test('a list filter brought back by Back still filters', async ({ page }) => {
  await page.goto('/engines/');
  await page.getByRole('searchbox').fill('superior');
  const rows = page.locator('#main [data-q]:visible');
  await expect(rows).toHaveCount(1);
  await rows.first().click();
  await page.waitForURL(/\/engines\/.+/);
  await page.goBack();
  await expect(page.getByRole('searchbox')).toHaveValue('superior');
  await expect(rows).toHaveCount(1);
});

test('the language menu keeps the page', async ({ page }) => {
  await page.goto('/faq/');
  await pickLanguage(page, 'Polski');
  await expect(page).toHaveURL(/\/pl\/faq\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
});

test.describe('a German browser', () => {
  test.use({ locale: 'de-DE' });

  test('opening / shows German at /de/ with one document load', async ({ page }) => {
    const documents: string[] = [];
    page.on('request', (r) => {
      if (r.resourceType() === 'document') documents.push(new URL(r.url()).pathname);
    });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page).toHaveURL(/\/de\/$/);
    expect(documents).toEqual(['/']);
  });

  test('an English guide page offers the German one', async ({ page }) => {
    await page.goto('/how-it-works/');
    await expect(page.locator('#lang-offer a[data-offer="de"]')).toBeVisible();
  });
});

test.describe('a Traditional Chinese browser', () => {
  test.use({ locale: 'zh-TW' });

  test('stays on English at /', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveURL(/localhost:\d+\/$/);
  });

  test('is offered no other language on an English guide page', async ({ page }) => {
    await page.goto('/faq/');
    await expect(page.locator('#lang-offer')).toBeHidden();
  });
});

test.describe('a Polish browser', () => {
  test.use({ locale: 'pl-PL' });

  test('opening / shows Polish at /pl/ with one document load', async ({ page }) => {
    const documents: string[] = [];
    page.on('request', (r) => {
      if (r.resourceType() === 'document') documents.push(new URL(r.url()).pathname);
    });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
    await expect(page).toHaveURL(/\/pl\/$/);
    expect(documents).toEqual(['/']);
  });

  test('after choosing English, / stays English', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/pl\/$/);
    await pickLanguage(page, 'English');
    await expect(page).toHaveURL(/localhost:\d+\/$/);
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveURL(/localhost:\d+\/$/);
  });

  test('/faq/ never redirects and offers Polish', async ({ page }) => {
    await page.goto('/faq/');
    await expect(page).toHaveURL(/\/faq\/$/);
    await expect(page.locator('[data-offer="pl"]')).toBeVisible();
  });

  test('offers Polish again on a reload of the page that first offered it', async ({ page }) => {
    await page.goto('/faq/');
    await page.reload();
    await expect(page.locator('[data-offer="pl"]')).toBeVisible();
  });

  test('× on the language offer removes it for good', async ({ page }) => {
    await page.goto('/faq/');
    const offer = page.locator('#lang-offer');
    await expect(offer.locator('[data-offer="pl"]')).toBeVisible();
    await offer.locator('[data-dismiss]').click();
    await expect(offer).toBeHidden();
    await page.reload();
    await expect(page.locator('#lang-offer')).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('offers nothing on the next page once the offer was left unanswered', async ({ page }) => {
    await page.goto('/faq/');
    await page.goto('/drum-maps/');
    await expect(page.locator('#lang-offer')).toBeHidden();
  });

  test('Back after switching returns to the previous language in place', async ({ page }) => {
    await page.goto('/pl/');
    await pickLanguage(page, 'English');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.goBack();
    await expect(page).toHaveURL(/\/pl\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  });
});

test('switching language on the converter keeps a loaded file', async ({ page }) => {
  await openPair(page);
  await addFiles(page, midFile('kick.mid', [{ channel: DRUMS, key: 24 }]));
  await pickLanguage(page, 'Polski');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  await expect(page.getByText('kick.mid')).toBeVisible();
});

test('switching language on the converter keeps its settings', async ({ page }) => {
  await openPair(page);
  await openSettings(page);
  await page.getByText('C-2', { exact: true }).click();
  await pickLanguage(page, 'Polski');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  await openSettings(page);
  await expect(page.getByRole('radio', { name: 'C-2' })).toBeChecked();
});

test('the Terms link on /pl/ opens the Polish terms', async ({ page }) => {
  await page.goto('/pl/');
  await expect(page.locator('footer a[href="/pl/terms/"]')).toHaveCount(1);
});

test('/pl/ marks the converter current and links the Polish FAQ', async ({ page }) => {
  await page.goto('/pl/');
  const nav = page.locator('header nav');
  await expect(nav.locator('a[aria-current="page"]')).toHaveAttribute('href', '/pl/');
  await expect(page.locator('a[href="/pl/faq/"]')).not.toHaveCount(0);
});

test('a language that cannot load from the menu says so and keeps the page', async ({ page, pageErrors }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Choose files' })).toBeVisible();
  await page.route(/locale-[\w-]+\.js$/, (r) => r.abort());
  await pickLanguage(page, 'Polski');
  await expect(page.getByText(/^Couldn't load Polski\. Check your connection and try again\.$/)).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('button', { name: 'Choose files' })).toBeVisible();
  expect(pageErrors.every((e) => /locale-[\w-]+\.js|Failed to load resource|Failed to fetch|dynamically imported/.test(e))).toBe(true);
  pageErrors.length = 0;
});

test('a blocked language file on /pl/ shows the Polish load-failure notice and no app', async ({ page, pageErrors }) => {
  await page.route(/locale-[\w-]+\.js$/, (r) => r.abort());
  await page.goto('/pl/');
  await expect(page.locator('#load-failed')).toBeVisible();
  await expect(page.locator('#load-failed')).toContainText('Nie udało się wczytać aplikacji Drumverter.');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  await expect(page.locator('#root > :not(h1.sr-only, nav.sr-only)')).toHaveCount(0);
  await expect(page.locator('#root > h1.sr-only')).toHaveCount(1);
  await expect(page.locator('#root > nav.sr-only a[href="/pl/convert/ggd-invasion-to-ezdrummer/"]')).toHaveCount(1);
  expect(pageErrors.every((e) => /locale-[\w-]+\.js|Failed to load resource/.test(e))).toBe(true);
  pageErrors.length = 0;
});

for (const [what, file] of [['whose entry script is gone', /index-[\w-]+\.js$/], ['whose entry script lacks a file it needs', /language-[\w-]+\.js$/]] as const) {
  test(`a page ${what} says so in its language and reloads`, async ({ page, pageErrors }) => {
    await page.route(file, (r) => r.fulfill({ status: 404 }));
    await page.goto('/pl/');
    await expect(page.locator('#load-failed')).toContainText('Nie udało się wczytać aplikacji Drumverter.');
    expect(pageErrors.every((e) => e.includes('Failed to load resource'))).toBe(true);
    pageErrors.length = 0;
    await page.unroute(file);
    await page.locator('#load-failed a').press('Enter');
    await expect(page.locator('#load-failed')).toBeHidden();
    await expect(page.locator('#root button').first()).toBeVisible();
  });
}

test('a page whose entry script is slow says nothing while it waits', async ({ page }) => {
  await page.route(/index-[\w-]+\.js$/, async (r) => {
    await new Promise((done) => setTimeout(done, 1500));
    await r.continue();
  });
  await page.goto('/pl/', { waitUntil: 'commit' });
  await expect(page.locator('#load-failed')).toHaveCount(1);
  await expect(page.locator('#load-failed')).toBeHidden();
  await expect(page.locator('#root button').first()).toBeVisible();
  await expect(page.locator('#load-failed')).toBeHidden();
});

test('a blocked language file on /pl/ sends load-failed with the kind locale and the error line', async ({ page, pageErrors }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'umami', {
      value: { track: (name: string, props?: unknown) => sessionStorage.setItem('sent', JSON.stringify([name, props])) },
    });
  });
  await page.route(/locale-[\w-]+\.js$/, (r) => r.abort());
  await page.goto('/pl/');
  await expect(page.locator('#load-failed')).toBeVisible();
  const sent = JSON.parse((await page.evaluate(() => sessionStorage.getItem('sent'))) ?? 'null') as [string, { kind: string; detail: string }];
  expect(sent).toEqual(['load-failed', { kind: 'locale', detail: expect.stringMatching(/^TypeError: /) }]);
  pageErrors.length = 0;
});

test.describe('after choosing Polski', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/faq/');
    await pickLanguage(page, 'Polski');
    await expect(page).toHaveURL(/\/pl\/faq\/$/);
  });

  test('an English page that has a Polish version opens in Polish', async ({ page }) => {
    await page.goto('/how-it-works/');
    await expect(page).toHaveURL(/\/pl\/how-it-works\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  });

  test('an English engine page opens in Polish', async ({ page }) => {
    await page.goto('/engines/ezdrummer/');
    await expect(page).toHaveURL(/\/pl\/engines\/ezdrummer\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  });

  test('the note maps link opens the Polish note maps', async ({ page }) => {
    await page.goto('/pl/');
    await page.locator('header nav a[href="/pl/engines/"]').click();
    await expect(page).toHaveURL(/\/pl\/engines\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  });

  test('a Polish engine page converts in the Polish converter', async ({ page }) => {
    await page.goto('/pl/engines/ezdrummer/');
    await page.locator('main a[href="/pl/#to=ezdrummer"]').click();
    await expect(page).toHaveURL(/\/pl\/#to=ezdrummer$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  });

  test('a converter link with engines keeps them in Polish', async ({ page }) => {
    await page.goto('/?from=ggd_invasion&to=ezdrummer');
    await expect(page).toHaveURL(/\/pl\/\?from=ggd_invasion&to=ezdrummer$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  });

  test('a converter fragment with engines keeps them in Polish', async ({ page }) => {
    await page.goto('/#from=ggd_invasion&to=ezdrummer');
    await expect(page).toHaveURL(/\/pl\/#from=ggd_invasion&to=ezdrummer$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  });
});

test('a German page calls the note maps Notenbelegungen in its nav', async ({ page }) => {
  await page.goto('/de/drum-maps/');
  const nav = page.getByRole('navigation', { name: 'Hauptnavigation' });
  await expect(nav.getByRole('link', { name: 'DAW-Drum-Maps', exact: true })).toHaveAttribute('aria-current', 'page');
  await nav.getByRole('link', { name: 'Notenbelegungen', exact: true }).click();
  await expect(page).toHaveURL('/de/engines/');
});
