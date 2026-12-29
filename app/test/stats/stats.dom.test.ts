import { afterEach, describe, expect, it, vi } from 'vitest';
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

  it('throws nothing at the app when the script cannot even be looked up', () => {
    Object.defineProperty(window, 'umami', {
      configurable: true,
      get: () => {
        throw new Error('blocked');
      },
    });
    try {
      expect(() => track('file-removed', { all: true })).not.toThrow();
    } finally {
      Object.defineProperty(window, 'umami', { configurable: true, writable: true, value: undefined });
    }
  });

  it('leaves no unhandled rejection when the script fails later', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    umami.mockReturnValueOnce(Promise.reject(new Error('offline')) as never);
    track('file-removed', { all: true });
    await new Promise((done) => setTimeout(done, 20));
    process.off('unhandledRejection', unhandled);
    expect(unhandled).not.toHaveBeenCalled();
  });

  describe('while the page loads', () => {
    const loading = (state: DocumentReadyState) => vi.spyOn(document, 'readyState', 'get').mockReturnValue(state);
    const removed = (file: boolean) => track('file-removed', { all: file });
    const sent = () => umami.mock.calls.map(([, props]) => props);

    afterEach(() => vi.restoreAllMocks());

    it('keeps the events until the script is there, in order', () => {
      loading('interactive');
      delete window.umami;
      removed(true);
      removed(false);
      window.umami = { track: umami };
      window.dispatchEvent(new Event('load'));
      expect(sent()).toEqual([{ all: true }, { all: false }]);
    });

    it('sends the kept events before one that finds the script, and each once', () => {
      loading('interactive');
      delete window.umami;
      removed(true);
      window.umami = { track: umami };
      removed(false);
      window.dispatchEvent(new Event('load'));
      expect(sent()).toEqual([{ all: true }, { all: false }]);
    });

    it('sends the rest when the script throws on one, and throws nothing at the app', () => {
      loading('interactive');
      delete window.umami;
      removed(true);
      removed(false);
      umami.mockImplementationOnce(() => {
        throw new Error('tracker');
      });
      window.umami = { track: umami };
      expect(() => window.dispatchEvent(new Event('load'))).not.toThrow();
      expect(sent()).toEqual([{ all: true }, { all: false }]);
    });

    it('forgets them when the script never came', () => {
      const state = loading('interactive');
      delete window.umami;
      removed(true);
      window.dispatchEvent(new Event('load'));
      state.mockReturnValue('complete');
      window.umami = { track: umami };
      removed(false);
      expect(sent()).toEqual([{ all: false }]);
    });
  });
});
