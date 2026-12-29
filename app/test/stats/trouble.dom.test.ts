import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeUmami } from '../umami';

const OWN = `${location.origin}/assets/index-AbC1.js`;
const thrownAt = (...files: string[]) =>
  Object.assign(new Error('secret song.mid'), { stack: ['Error: secret song.mid', ...files.map((file) => `    at Xe (${file}:1:2345)`)].join('\n') });

describe('trouble', () => {
  const umami = fakeUmami();
  let trouble: typeof import('../../src/stats/trouble');

  beforeEach(async () => {
    vi.resetModules();
    trouble = await import('../../src/stats/trouble');
  });

  afterEach(() => vi.useRealTimers());

  it('counts each kind once a page', () => {
    trouble.meet('rack-failed');
    trouble.meet('rack-failed');
    trouble.meet('worker-died');
    expect(umami.mock.calls).toEqual([['trouble-met', { what: 'rack-failed' }], ['trouble-met', { what: 'worker-died' }]]);
  });

  it('counts work that takes longer than ten seconds', async () => {
    vi.useFakeTimers();
    let finish = (_value: string) => {};
    const work = trouble.watched(new Promise<string>((resolve) => (finish = resolve)), 'slow-load');
    await vi.advanceTimersByTimeAsync(9_999);
    expect(umami).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(umami).toHaveBeenCalledWith('trouble-met', { what: 'slow-load' });
    finish('done');
    await expect(work).resolves.toBe('done');
  });

  it.each([['ends', () => Promise.resolve(1)], ['fails', () => Promise.reject(new Error('x'))]])('does not count work that %s in time', async (_, work) => {
    vi.useFakeTimers();
    await trouble.watched<number>(work(), 'slow-convert').catch(() => undefined);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(umami).not.toHaveBeenCalled();
  });

  describe('an error nothing caught', () => {
    const stops: (() => void)[] = [];

    beforeEach(() => {
      const add = window.addEventListener.bind(window);
      const spy = vi.spyOn(window, 'addEventListener').mockImplementation((type: string, listener: EventListenerOrEventListenerObject) => {
        add(type, listener);
        stops.push(() => window.removeEventListener(type, listener));
      });
      trouble.watchUnhandled();
      spy.mockRestore();
    });

    afterEach(() => stops.splice(0).forEach((stop) => stop()));

    const thrown = (error: unknown) => window.dispatchEvent(new ErrorEvent('error', { error }));
    const rejected = (reason: unknown) => window.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason }));

    it('is counted by its place in the app and none of its words', () => {
      thrown(thrownAt(OWN));
      expect(umami.mock.calls).toEqual([['trouble-met', { what: 'unhandled', at: 'index-AbC1.js:1:2345' }]]);
    });

    it('is placed at the nearest frame of the app', () => {
      thrown(thrownAt('chrome-extension://abc/assets/index-x.js', OWN));
      expect(umami).toHaveBeenCalledWith('trouble-met', { what: 'unhandled', at: 'index-AbC1.js:1:2345' });
    });

    it.each([
      ['an extension', 'chrome-extension://abc/assets/index-AbC1.js'],
      ['another site', 'https://example.com/assets/index-AbC1.js'],
      ['an address with a query', `${OWN}?file=secret.mid`],
      ['an address whose query ends like a file of ours', `${OWN}?file=/PrivateDemo.js`],
      ['a folder below the assets', `${location.origin}/assets/private/index-AbC1.js`],
    ])('is not counted when it comes from %s', (_, file) => {
      thrown(thrownAt(file));
      rejected(thrownAt(file));
      expect(umami).not.toHaveBeenCalled();
    });

    it('is not counted, and throws nothing of its own, when it cannot be read', () => {
      thrown(Object.defineProperty(new Error('x'), 'stack', { get: () => {
        throw new Error('no');
      } }));
      expect(umami).not.toHaveBeenCalled();
    });

    it('is counted without a place when a rejection is no Error', () => {
      rejected({ kind: 'internal', detail: 'secret song.mid' });
      expect(umami.mock.calls).toEqual([['trouble-met', { what: 'unhandled' }]]);
    });
  });
});
