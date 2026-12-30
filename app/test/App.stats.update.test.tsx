import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../src/App';
import { builtEntry, type Published } from '../src/browser/build';
import { MINUTE, millis, now } from '../src/browser/time';
import { updateCheck } from '../src/browser/update';
import { addMidi, convert, pickEngines, store } from './eventSteps';
import { recordDownloads } from './downloads';
import { RUNTIME } from './runtime';
import { fakeUmami } from './umami';

recordDownloads();

const OWN = builtEntry('/assets/index-own.js');
const NEWER: Published = { build: builtEntry('/assets/index-newer.js') };

async function startOutdated(): Promise<void> {
  const updates = updateCheck(OWN, {
    published: () => Promise.resolve(NEWER),
    note: null,
    leave: () => true,
    tag: null,
    loadedFor: () => millis(2 * MINUTE),
    now,
    visible: () => true,
    onWake: () => () => {},
    onLoadFailed: () => () => {},
  });
  render(<App runtime={{ ...RUNTIME, updates }} />);
  await waitFor(() => expect(screen.getByText('FROM')).toBeInTheDocument());
}

const notice = () => screen.findByRole('status', { name: 'New version' });

describe('the update notice in the app', () => {
  const umami = fakeUmami();

  it('shows what the runtime watch found', async () => {
    await startOutdated();
    expect(await notice()).toHaveTextContent('A new version of Drumverter is out.');
  });

  it('sends update-shown with the page age', async () => {
    await startOutdated();
    await notice();
    expect(umami.mock.calls).toEqual([['update-shown', { age: 'hour', failed: false, files: false }]]);
  });

  it('names the lost files once a file is added', async () => {
    await startOutdated();
    await notice();
    await addMidi('a.mid');
    expect(await notice()).toHaveTextContent('Reloading clears the files you added.');
  });

  it('raises no tip ask for a download made under the notice', async () => {
    store('tip', { downloads: 2 });
    await startOutdated();
    await notice();
    await pickEngines();
    await addMidi('a.mid');
    await convert();
    await userEvent.click(screen.getByRole('link', { name: '↓ Download .mid' }));
    expect(screen.queryByRole('group', { name: 'Leave a tip' })).toBeNull();
    expect(umami).not.toHaveBeenCalledWith('tip-asked', expect.anything());
  });
});
