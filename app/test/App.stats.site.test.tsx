import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { ErrorBoundary } from '../src/site/ErrorBoundary';
import type { Runtime } from '../src/convert/run/runtime';
import { addMidi, convert, pickEngines, startApp, store } from './eventSteps';
import { recordDownloads } from './downloads';
import { RUNTIME } from './runtime';
import { fakeUmami, sentBy } from './umami';

recordDownloads();

const header = () => within(screen.getByRole('navigation', { name: 'Main' }));
const footer = () => within(screen.getByRole('navigation', { name: 'Site' }));

function Boom(): never {
  throw new Error('render exploded');
}

describe('the events of language, navigation, tips and failures', () => {
  const umami = fakeUmami();

  const sent = sentBy(umami);

  /** Clicks without following the link: the page here has nowhere to go. */
  const click = async (element: HTMLElement) => {
    document.addEventListener('click', (e) => e.preventDefault(), { once: true, capture: true });
    await userEvent.click(element);
  };

  it('tell the pages, dialogs and languages opened, and nothing for the page and language already shown', async () => {
    await startApp();
    await click(header().getByRole('link', { name: 'Converter' }));
    await click(screen.getByRole('link', { name: 'English', hidden: true }));
    expect(sent()).toEqual([]);
    await click(header().getByRole('link', { name: 'Note maps' }));
    await click(footer().getByRole('link', { name: 'Note maps' }));
    expect(sent()).toEqual([
      ['nav-used', { target: 'noteMaps', where: 'header' }],
      ['nav-used', { target: 'noteMaps', where: 'footer' }],
    ]);
    await click(footer().getByRole('link', { name: 'Buy me a coffee' }));
    expect(sent()).toEqual([['tip-answered', { answer: 'other', where: 'footer', site: 'converter' }]]);
    await click(screen.getByRole('link', { name: 'Polski', hidden: true }));
    expect(sent()).toEqual([['language-picked', { to: 'pl', where: 'app' }]]);
  });

  it.each([['FAQ', 'faq'], ['How to use', 'guide']])('tell the section opened from the footer: %s', async (name, section) => {
    await startApp();
    await click(footer().getByRole('link', { name }));
    expect(sent()).toEqual([['section-opened', { section }]]);
  });

  it.each([
    ['link', '€5', '5'],
    ['link', 'Other amount', 'other'],
    ['button', 'Close', 'closed'],
  ] as const)('tell the tip asked for once and its answer: %s %s', async (role, name, answer) => {
    store('tip', { downloads: 2 });
    await startApp();
    await pickEngines();
    await addMidi('a.mid');
    await convert();
    sent();
    await userEvent.click(screen.getByRole('link', { name: '↓ Download .mid' }));
    const toast = await screen.findByRole('group', { name: 'Leave a tip' });
    expect(sent()).toEqual([['downloaded', { files: 1, how: 'single' }], ['tip-asked', { after: 'converted', site: 'converter' }]]);
    await click(within(toast).getByRole(role, { name }));
    expect(sent()).toEqual([['tip-answered', { answer, where: 'toast', site: 'converter' }]]);
  });

  it('tell why the converter cannot load', async () => {
    const failing: Runtime = { ...RUNTIME, load: () => Promise.reject(new Error('wasm boom')) };
    render(<App runtime={failing} />);
    await waitFor(() => expect(umami).toHaveBeenCalled());
    expect(sent()).toEqual([['load-failed', { kind: 'wasmUnavailable', detail: 'wasm boom' }]]);
  });

  it('tell a crash, and the reset confirmed on its screen', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ErrorBoundary onReload={vi.fn()}><Boom /></ErrorBoundary>);
    expect(sent()).toEqual([['crashed', {
      error: 'Error: render exploded',
      thrown: expect.stringMatching(/^Boom@/),
      components: expect.stringMatching(/^Boom@/),
    }]]);
    await userEvent.click(screen.getByRole('button', { name: 'Reset saved data…' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete and reload' }));
    expect(sent()).toEqual([['storage-cleared']]);
  });
});
