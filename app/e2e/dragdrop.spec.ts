import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { Page, TestInfo } from '@playwright/test';
import { unzipSync } from 'fflate';
import { DRUMS, expect, hitKeys, midi, openPair, test } from './fixtures';
import { chipMenu, convert, download, exportedPreset, leaveEditor, openEditor, presetChip, saveKickPreset } from './steps';

async function drop(page: Page, name: string, bytes: Buffer, ...more: { name: string; bytes: Buffer }[]) {
  const files = [{ name, bytes }, ...more].map((f) => ({ name: f.name, data: [...f.bytes] }));
  const dataTransfer = await page.evaluateHandle(
    (dropped) => {
      const dt = new DataTransfer();
      for (const f of dropped) dt.items.add(new File([new Uint8Array(f.data)], f.name));
      return dt;
    },
    files,
  );
  await page.dispatchEvent('main', 'dragenter', { dataTransfer });
  await expect(page.getByText('DROP .MID', { exact: true })).toBeVisible();
  await page.dispatchEvent('main', 'drop', { dataTransfer });
  await expect(page.getByText('DROP .MID', { exact: true })).toBeHidden();
}

test('a dropped MIDI file joins the list', async ({ page }) => {
  await openPair(page);
  await drop(page, 'dropped.mid', midi([{ channel: DRUMS, key: 24 }]));
  await expect(page.getByText('dropped.mid')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Convert/ })).toBeEnabled();
});

test('a dropped file of another type is refused with a reason', async ({ page }) => {
  await openPair(page);
  await drop(page, 'notes.txt', Buffer.from('not midi'));
  await expect(page.getByText(/Skipped notes\.txt — only \.mid files/)).toBeVisible();
});

test('a .mid and a .txt dropped together: the first joins, the second is named as skipped', async ({ page }) => {
  await openPair(page);
  await drop(page, 'groove.mid', midi([{ channel: DRUMS, key: 24 }]), { name: 'notes.txt', bytes: Buffer.from('not midi') });
  await expect(page.locator('[data-state]').filter({ hasText: 'groove.mid' })).toBeVisible();
  await expect(page.getByText(/Skipped notes\.txt — only \.mid files/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Convert 1 file to EZdrummer 3' })).toBeEnabled();
});

test('a dropped preset file is imported', async ({ page }) => {
  await saveKickPreset(page, 'Dropped kit');
  const file = await exportedPreset(page, 'Dropped kit');
  await chipMenu(page, 'Dropped kit', 'Delete');
  await expect(presetChip(page, 'Dropped kit')).toHaveCount(0);
  await drop(page, 'Dropped kit.json', file);
  await expect(page.getByText("Imported 'Dropped kit'.")).toBeVisible();
  await expect(presetChip(page, 'Dropped kit')).toBeVisible();
});

test('a drop on the open note editor is answered there, and its MIDI file joins the list', async ({ page }) => {
  await openPair(page);
  await openEditor(page);
  await drop(page, 'late.mid', midi([{ channel: DRUMS, key: 24 }]), { name: 'notes.txt', bytes: Buffer.from('not midi') });
  await expect(page.getByRole('heading', { name: 'Edit notes' })).toBeVisible();
  await expect(page.getByText('Added late.mid.')).toBeInViewport();
  await expect(page.getByText(/Skipped notes\.txt — only \.mid files/)).toBeInViewport();
  await leaveEditor(page);
  await expect(page.locator('[data-state]').filter({ hasText: 'late.mid' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Convert 1 file to EZdrummer 3' })).toBeEnabled();
});

test.describe('from the desktop', () => {
  /** Kick hits, `count` of them, so a converted file tells which one it was. */
  const kicks = (count: number) => midi(Array.from({ length: count }, () => ({ channel: DRUMS, key: 24, gap: 120 })));

  /** Writes `files`, by their paths, to this test's own folder on disk; returns where `path` lies there. */
  async function onDisk(info: TestInfo, files: Record<string, Buffer | string>) {
    for (const [path, bytes] of Object.entries(files)) {
      await mkdir(dirname(info.outputPath(path)), { recursive: true });
      await writeFile(info.outputPath(path), bytes);
    }
    return (path: string) => join(info.outputDir, path);
  }

  /** Drops what the browser gets from the system: files and folders at `paths`, or text, as some DAWs hand over a clip. */
  async function dropFromSystem(page: Page, paths: string[], text?: string) {
    const session = await page.context().newCDPSession(page);
    const data = { items: text === undefined ? [] : [{ mimeType: 'text/plain', data: text }], files: paths, dragOperationsMask: 1 };
    for (const type of ['dragEnter', 'dragOver', 'drop'] as const) {
      await session.send('Input.dispatchDragEvent', { type, x: 200, y: 200, data });
    }
    await expect(page.getByText('DROP .MID', { exact: true })).toBeHidden();
  }

  const chips = (page: Page) => page.locator('[data-state]').filter({ has: page.getByRole('button', { name: /^Remove / }) });
  const chip = (page: Page, name: string) => chips(page).filter({ has: page.getByText(name, { exact: true }) });

  test('a folder brings the MIDI files of all its folders, and the zip keeps them in those folders', async ({ page }, info) => {
    const at = await onDisk(info, {
      'Grooves/intro.mid': kicks(1),
      'Grooves/Beats/01.mid': kicks(2),
      'Grooves/Fills/01.mid': kicks(3),
      'Grooves/Fills/Short/02.MIDI': kicks(4),
      'Grooves/Fills/._01.mid': 'what macOS keeps beside a file',
      'Grooves/readme.txt': 'about the pack',
      'Grooves/kit.json': '{}',
    });
    await openPair(page);
    await dropFromSystem(page, [at('Grooves')]);
    await expect(chips(page)).toHaveCount(4);
    for (const name of ['Grooves/intro.mid', 'Grooves/Beats/01.mid', 'Grooves/Fills/01.mid', 'Grooves/Fills/Short/02.MIDI']) {
      await expect(chip(page, name)).toHaveAttribute('data-state', 'ok');
    }
    await expect(page.getByText(/^Skipped|^Couldn't/)).toHaveCount(0);

    await convert(page, 4);
    const zip = unzipSync(await download(page, page.getByRole('button', { name: /Download 4 files \(\.zip\)/ })));
    expect(Object.fromEntries(Object.entries(zip).map(([name, bytes]) => [name, hitKeys(bytes).length]))).toEqual({
      'Grooves/intro-ezdrummer.mid': 1,
      'Grooves/Beats/01-ezdrummer.mid': 2,
      'Grooves/Fills/01-ezdrummer.mid': 3,
      'Grooves/Fills/Short/02-ezdrummer.mid': 4,
    });
  });

  test('a file that came in a folder is saved under its own name', async ({ page }, info) => {
    const at = await onDisk(info, { 'Grooves/Beats/verse.mid': kicks(1) });
    await openPair(page);
    await dropFromSystem(page, [at('Grooves')]);
    await convert(page);
    const saved = page.waitForEvent('download');
    await page.getByRole('link', { name: /Download \.mid/ }).click();
    expect((await saved).suggestedFilename()).toBe('verse-ezdrummer.mid');
  });

  test('a folder of more files than the browser hands over at once comes in whole', async ({ page }, info) => {
    const at = await onDisk(info, Object.fromEntries(Array.from({ length: 250 }, (_, i) => [`Pack/${i + 1}.mid`, kicks(1)])));
    await openPair(page);
    await dropFromSystem(page, [at('Pack')]);
    await expect(chips(page)).toHaveCount(250);
    await expect(chips(page).nth(1)).toContainText('Pack/2.mid');
    await expect(page.getByRole('button', { name: 'Convert 250 files to EZdrummer 3' })).toBeEnabled();
  });

  test('files of one name in two folders stay two files, and a folder dropped again takes its own place', async ({ page }, info) => {
    const at = await onDisk(info, { 'Beats/01.mid': kicks(1), 'Fills/01.mid': kicks(2) });
    await openPair(page);
    await dropFromSystem(page, [at('Beats')]);
    await expect(chip(page, 'Beats/01.mid')).toBeVisible();
    await dropFromSystem(page, [at('Fills')]);
    await expect(chip(page, 'Fills/01.mid')).toBeVisible();
    await expect(chips(page)).toHaveCount(2);
    await dropFromSystem(page, [at('Fills')]);
    await expect(page.getByText('Replaced Fills/01.mid with the file you just added.')).toBeVisible();
    await expect(chips(page)).toHaveCount(2);
  });

  test('a folder, a loose file and a file of another type come in together', async ({ page }, info) => {
    const at = await onDisk(info, { 'Beats/01.mid': kicks(1), 'loose.mid': kicks(1), 'notes.txt': 'not midi' });
    await openPair(page);
    await dropFromSystem(page, [at('Beats'), at('loose.mid'), at('notes.txt')]);
    await expect(chip(page, 'Beats/01.mid')).toBeVisible();
    await expect(chip(page, 'loose.mid')).toBeVisible();
    await expect(chips(page)).toHaveCount(2);
    await expect(page.getByText(/^Skipped notes\.txt — only \.mid files/)).toBeVisible();
  });

  test('a folder without a MIDI file is named as skipped', async ({ page }, info) => {
    const at = await onDisk(info, { 'Samples/kick.wav': 'sound' });
    await openPair(page);
    await dropFromSystem(page, [at('Samples')]);
    await expect(page.getByText(/^Skipped Samples — only \.mid files/)).toBeVisible();
    await expect(chips(page)).toHaveCount(0);
  });

  test('a folder dropped on the open note editor is answered there in a few names', async ({ page }, info) => {
    const at = await onDisk(info, Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`Pack/${i + 1}.mid`, kicks(1)])));
    await openPair(page);
    await openEditor(page);
    await dropFromSystem(page, [at('Pack')]);
    await expect(page.getByText(/^Added Pack\/1\.mid, .*Pack\/10\.mid, \+2\.$/)).toBeInViewport();
    await leaveEditor(page);
    await expect(chips(page)).toHaveCount(12);
  });

  test('a drop without a file says so, and the message can be dismissed', async ({ page }) => {
    await openPair(page);
    await dropFromSystem(page, [], 'a clip');
    const message = page.getByText(/^Nothing was added: that drop had no file in it\./);
    await expect(message).toBeVisible();
    await page.getByRole('button', { name: 'Dismiss' }).click();
    await expect(message).toHaveCount(0);
    await expect(chips(page)).toHaveCount(0);
  });

  test('a drop without a file on the open note editor is answered there', async ({ page }) => {
    await openPair(page);
    await openEditor(page);
    await dropFromSystem(page, [], 'a clip');
    await expect(page.getByText(/^Nothing was added: that drop had no file in it\./)).toBeInViewport();
  });
});
