import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { builtEntry, type Unreadable } from '../src/browser/build';
import { writeStored } from '../src/browser/storage';
import { NO_UPDATES, type Applied, type Outdated, type UpdateCheck } from '../src/browser/update';
import { closeTipAsk, noteDownload } from '../src/tip/tipNote';
import { ToastSlot } from '../src/ToastSlot';
import { fakeUmami } from './umami';

const NEWER: Outdated = { latest: builtEntry('/assets/index-newer.js'), failed: false, age: 'hour' };
const NEWEST: Outdated = { latest: builtEntry('/assets/index-newest.js'), failed: false, age: 'day' };

interface FakeUpdates {
  check: UpdateCheck;
  find: (outdated: Outdated | null) => void;
  fail: (why: Unreadable) => void;
}

function fakeUpdates(applied: Applied | null = null): FakeUpdates {
  let outdated: Outdated | null = null;
  let unreadable: Unreadable | null = null;
  const listeners = new Set<() => void>();
  const tell = () => listeners.forEach((listener) => listener());
  const check: UpdateCheck = {
    watch: vi.fn(() => () => {}),
    loadFailed: () => {},
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    outdated: () => outdated,
    unreadable: () => unreadable,
    applied,
    dismiss: vi.fn(() => {
      outdated = null;
      tell();
    }),
    reloading: vi.fn(() => true),
  };
  return {
    check,
    find: (next) => {
      outdated = next;
      act(tell);
    },
    fail: (why) => {
      unreadable = why;
      act(tell);
    },
  };
}

interface Drawn {
  reload: ReturnType<typeof vi.fn>;
  onFocusMain: ReturnType<typeof vi.fn>;
  redraw: (next: { tips?: boolean; files?: boolean }) => void;
}

function draw(updates: UpdateCheck, { tips = true, files = false } = {}): Drawn {
  const reload = vi.fn();
  const onFocusMain = vi.fn();
  const slot = (shown: { tips: boolean; files: boolean }) => (
    <>
      <button type="button">Opener</button>
      <ToastSlot updates={updates} tips={shown.tips} files={shown.files} presetsUnsaved={false} onFocusMain={onFocusMain} reload={reload} />
    </>
  );
  const view = render(slot({ tips, files }));
  return { reload, onFocusMain, redraw: (next) => view.rerender(slot({ tips, files, ...next })) };
}

const notice = () => screen.queryByRole('status', { name: 'New version' });
const tipAsk = () => screen.queryByRole('group', { name: 'Leave a tip' });

function askForTip(): void {
  writeStored('tip', JSON.stringify({ downloads: 2, shownAt: null, tippedAt: null }));
  act(() => noteDownload('converted', NO_UPDATES));
}

describe('ToastSlot', () => {
  const umami = fakeUmami();
  const sent = (event: string) => umami.mock.calls.filter(([name]) => name === event);

  beforeEach(() => {
    localStorage.clear();
    act(() => closeTipAsk());
  });

  it('shows nothing and sends nothing on a page no build made', () => {
    draw(NO_UPDATES);
    expect(notice()).toBeNull();
    expect(umami).not.toHaveBeenCalled();
  });

  it('starts the watch for a newer build', () => {
    const updates = fakeUpdates();
    draw(updates.check);
    expect(updates.check.watch).toHaveBeenCalledOnce();
  });

  it('shows the notice for a newer build', () => {
    const updates = fakeUpdates();
    draw(updates.check);
    updates.find(NEWER);
    expect(notice()).toHaveTextContent('A new version of Drumverter is out.');
  });

  it('sends update-shown once, whatever redraws the notice', () => {
    const updates = fakeUpdates();
    const { redraw } = draw(updates.check);
    updates.find(NEWER);
    redraw({ files: true });
    expect(sent('update-shown')).toEqual([['update-shown', { age: 'hour', failed: false, files: false }]]);
  });

  it('sends update-shown again when the notice turns into its failed form', () => {
    const updates = fakeUpdates();
    draw(updates.check, { files: true });
    updates.find(NEWER);
    updates.find({ ...NEWER, failed: true });
    expect(sent('update-shown')).toEqual([
      ['update-shown', { age: 'hour', failed: false, files: true }],
      ['update-shown', { age: 'hour', failed: true, files: true }],
    ]);
  });

  it('keeps the notice back while the tip ask is open', () => {
    const updates = fakeUpdates();
    draw(updates.check);
    askForTip();
    updates.find(NEWER);
    expect(tipAsk()).not.toBeNull();
    expect(notice()).toBeNull();
    expect(sent('update-shown')).toEqual([]);
  });

  it('shows the notice, and counts it, once the tip ask closes', async () => {
    const updates = fakeUpdates();
    draw(updates.check);
    askForTip();
    updates.find(NEWER);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(notice()).not.toBeNull();
    expect(sent('update-shown')).toHaveLength(1);
  });

  it('draws no tip ask in the editor, and closes an open one there', () => {
    const updates = fakeUpdates();
    const { redraw } = draw(updates.check);
    askForTip();
    redraw({ tips: false });
    expect(tipAsk()).toBeNull();
    redraw({ tips: true });
    expect(tipAsk()).toBeNull();
  });

  it('shows the notice in the editor', () => {
    const updates = fakeUpdates();
    draw(updates.check, { tips: false });
    updates.find(NEWER);
    expect(notice()).not.toBeNull();
  });

  it('dismisses the notice on its close button', async () => {
    const updates = fakeUpdates();
    draw(updates.check);
    updates.find(NEWER);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(updates.check.dismiss).toHaveBeenCalledOnce();
    expect(notice()).toBeNull();
  });

  it('sends update-dismissed with how it was closed and what was on screen', async () => {
    const updates = fakeUpdates();
    draw(updates.check, { files: true });
    updates.find(NEWER);
    screen.getByRole('button', { name: 'Reload' }).focus();
    await userEvent.keyboard('{Escape}');
    expect(sent('update-dismissed')).toEqual([['update-dismissed', { how: 'escape', failed: false, files: true }]]);
  });

  it('gives focus back to the element that had it when the notice came up', async () => {
    const updates = fakeUpdates();
    const { onFocusMain } = draw(updates.check);
    screen.getByRole('button', { name: 'Opener' }).focus();
    updates.find(NEWER);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('button', { name: 'Opener' })).toHaveFocus();
    expect(onFocusMain).not.toHaveBeenCalled();
  });

  it('hands focus to the main card when the element that had it is gone', async () => {
    const updates = fakeUpdates();
    const { onFocusMain } = draw(updates.check);
    const gone = document.body.appendChild(document.createElement('button'));
    gone.focus();
    updates.find(NEWER);
    gone.remove();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onFocusMain).toHaveBeenCalledOnce();
  });

  it('sends update-reloaded with the page age, what was on screen and whether the note was kept', async () => {
    const updates = fakeUpdates();
    draw(updates.check, { files: true });
    updates.find(NEWEST);
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(sent('update-reloaded')).toEqual([['update-reloaded', { age: 'day', failed: false, files: true, noted: true }]]);
  });

  it('leaves the reload note before it reloads', async () => {
    const updates = fakeUpdates();
    const order: string[] = [];
    vi.mocked(updates.check.reloading).mockImplementation(() => order.push('note') > 0);
    const { reload } = draw(updates.check);
    reload.mockImplementation(() => order.push('reload'));
    updates.find(NEWEST);
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(order).toEqual(['note', 'reload']);
  });

  it('sends update-applied once for the reload that loaded this page', () => {
    const updates = fakeUpdates({ from: 'abc1234', result: 'landed' });
    const { redraw } = draw(updates.check);
    redraw({ files: true });
    expect(sent('update-applied')).toEqual([['update-applied', { from: 'abc1234', result: 'landed' }]]);
  });

  it('sends no update-applied without a note', () => {
    draw(fakeUpdates().check);
    expect(sent('update-applied')).toEqual([]);
  });

  it('sends update-check-failed with why the version file was unreadable', () => {
    const updates = fakeUpdates();
    draw(updates.check);
    updates.fail('status');
    expect(sent('update-check-failed')).toEqual([['update-check-failed', { why: 'status' }]]);
  });
});
