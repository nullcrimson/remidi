import { expect, openPair, test } from './fixtures';
import { chosenEngine, leaveEditor, openEditor, openSettings, pickEngine, press, retarget, targetNote } from './steps';

test('the last engines, settings and unsaved edits come back on a fresh visit', async ({ page }) => {
  await openPair(page);
  await openSettings(page);
  await press(page.getByRole('radiogroup', { name: 'Octaves start at' }).getByText('C-2'));
  await page.getByRole('combobox', { name: 'Drum channel' }).selectOption('All channels');
  await press(page.getByRole('radiogroup', { name: 'Missing drums' }).getByText('Drop', { exact: true }));
  await openEditor(page);
  await retarget(page, 'Kick', 'F1');
  await leaveEditor(page);

  await page.goto('/');
  await expect(chosenEngine(page, 'FROM')).toHaveText('GetGood Drums Invasion');
  await expect(chosenEngine(page, 'TO')).toHaveText('EZdrummer 3');
  await openSettings(page);
  await expect(page.getByRole('radio', { name: 'C-2' })).toBeChecked();
  await expect(page.getByRole('combobox', { name: 'Drum channel' })).toHaveValue('all');
  await expect(page.getByRole('radio', { name: 'Drop' })).toBeChecked();
  await expect(page.getByRole('button', { name: '1 drum edited — review changes', exact: true })).toBeVisible();

  await openEditor(page);
  await expect(targetNote(page, 'Kick')).toHaveText('F1');
});

test('a link with engines wins over the remembered ones', async ({ page }) => {
  await openPair(page);

  await page.goto('/?from=ezdrummer&to=general_midi');
  await expect(chosenEngine(page, 'FROM')).toHaveText('EZdrummer 3');
  await expect(chosenEngine(page, 'TO')).toHaveText(/General MIDI/);
});

test('a page opened by a link keeps the engines and edits chosen since through a reload', async ({ page }) => {
  await page.goto('/#from=ggd_invasion&to=general_midi');
  await pickEngine(page, 'TO', 'ezdrummer 3', 'EZdrummer 3');
  await openEditor(page);
  await retarget(page, 'Kick', 'E2');
  await leaveEditor(page);

  await page.reload();
  await expect(chosenEngine(page, 'TO')).toHaveText('EZdrummer 3');
  await expect(page.getByRole('button', { name: '1 drum edited — review changes', exact: true })).toBeVisible();

  await page.goto('/engines/');
  await page.goBack();
  await expect(chosenEngine(page, 'TO')).toHaveText('EZdrummer 3');
  await expect(page.getByRole('button', { name: '1 drum edited — review changes', exact: true })).toBeVisible();
});

test('two tabs keep their own engines and edits', async ({ page, context }) => {
  await openPair(page);
  await openEditor(page);
  await retarget(page, 'Kick', 'E2');
  await leaveEditor(page);

  const other = await context.newPage();
  await other.goto('/#from=bfd3&to=general_midi');
  await expect(chosenEngine(other, 'FROM')).toHaveText(/^BFD3/);

  await page.reload();
  await expect(chosenEngine(page, 'FROM')).toHaveText('GetGood Drums Invasion');
  await expect(page.getByRole('button', { name: '1 drum edited — review changes', exact: true })).toBeVisible();
  await other.reload();
  await expect(chosenEngine(other, 'FROM')).toHaveText(/^BFD3/);
});

test('choosing the engine already chosen keeps the edits', async ({ page }) => {
  await openPair(page);
  await openEditor(page);
  await retarget(page, 'Kick', 'E2');
  await leaveEditor(page);
  await pickEngine(page, 'FROM', 'invasion', 'GetGood Drums Invasion');
  await expect(page.getByRole('button', { name: '1 drum edited — review changes', exact: true })).toBeVisible();
});

test('a link with engines keeps the remembered settings', async ({ page }) => {
  await openPair(page);
  await openSettings(page);
  await press(page.getByRole('radiogroup', { name: 'Octaves start at' }).getByText('C-2'));
  await expect(page.getByRole('radio', { name: 'C-2' })).toBeChecked();

  await page.goto('/?from=ezdrummer&to=general_midi');
  await openSettings(page);
  await expect(page.getByRole('radio', { name: 'C-2' })).toBeChecked();
});

test('a damaged saved session still opens the converter', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a rule about the store, not the layout');
  await page.addInitScript(() => {
    localStorage.setItem('midiremap:session', '{"src": broken');
    localStorage.setItem('midiremap:mappings', 'not json at all');
  });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Choose files' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^FROM/ })).toBeVisible();
});

test('Back to a page still held by the browser brings back its own engines, also after a reload', async ({ page }) => {
  await openPair(page);
  await openEditor(page);
  await retarget(page, 'Kick', 'E2');
  await leaveEditor(page);
  await page.goto('/#from=bfd3&to=general_midi&visit=2');
  await expect(chosenEngine(page, 'FROM')).toHaveText(/^BFD3/);

  await page.goBack();
  await expect(chosenEngine(page, 'FROM')).toHaveText('GetGood Drums Invasion');
  await page.reload();
  await expect(chosenEngine(page, 'FROM')).toHaveText('GetGood Drums Invasion');
  await expect(page.getByRole('button', { name: '1 drum edited — review changes', exact: true })).toBeVisible();
});
