import { describe, expect, it } from 'vitest';
import { track } from '../../src/stats/stats';
import { fakeUmami } from '../umami';

describe('track', () => {
  const umami = fakeUmami();

  it('hands the event and its properties to Umami', () => {
    track('convert-failed', { from: 'ggd_invasion', to: 'ezdrummer', kind: 'badMidi' });
    expect(umami).toHaveBeenCalledWith('convert-failed', { from: 'ggd_invasion', to: 'ezdrummer', kind: 'badMidi' });
  });

  it('does nothing when the Umami script is not loaded', () => {
    delete window.umami;
    expect(() => track('downloaded', { files: 1, how: 'single' })).not.toThrow();
  });
});
