import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { addMidi, convert, pickEngines, startApp } from './eventSteps';
import { fakeUmami, sentBy } from './umami';

describe('left-unconverted', () => {
  const umami = fakeUmami();
  const sent = sentBy(umami);
  const leave = () => {
    sent();
    window.dispatchEvent(new Event('pagehide'));
    return sent();
  };

  it('is sent with what converting waited for: the engines', async () => {
    await startApp();
    await addMidi('a.mid');
    expect(leave()).toEqual([['left-unconverted', { waiting: 'engines', files: 'one' }]]);
  });

  it('is sent with nothing when only the click was missing', async () => {
    await startApp();
    await pickEngines();
    await addMidi('a.mid', 'b.mid');
    expect(leave()).toEqual([['left-unconverted', { waiting: 'nothing', files: 'few' }]]);
  });

  it('is not sent without files', async () => {
    await startApp();
    expect(leave()).toEqual([]);
  });

  it('is not sent after a conversion, also when a file or a setting changed since', async () => {
    await startApp();
    await pickEngines();
    await addMidi('a.mid', 'b.mid');
    await convert();
    expect(leave()).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Convert more' }));
    expect(leave()).toEqual([]);
  });

  it('is sent again for a file added after a conversion', async () => {
    await startApp();
    await pickEngines();
    await addMidi('a.mid');
    await convert();
    await addMidi('b.mid');
    expect(leave()).toEqual([['left-unconverted', { waiting: 'nothing', files: 'few' }]]);
  });
});
