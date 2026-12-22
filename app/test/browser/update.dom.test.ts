import { afterEach, describe, expect, it, vi } from 'vitest';
import { browserTab } from '../../src/browser/update';

const stops: (() => void)[] = [];

afterEach(() => {
  stops.splice(0).forEach((stop) => stop());
  sessionStorage.clear();
  document.head.replaceChildren();
  vi.restoreAllMocks();
});

describe('the tab of a browser page', () => {
  it('wakes the watch when the tab comes into view and when the page returns from the back-forward cache', () => {
    const woken = vi.fn();
    stops.push(browserTab().onWake(woken));
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('pageshow'));
    expect(woken).toHaveBeenCalledTimes(2);
  });

  it('stops waking the watch once stopped', () => {
    const woken = vi.fn();
    browserTab().onWake(woken)();
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('pageshow'));
    expect(woken).not.toHaveBeenCalled();
  });

  it('hears a file the bundler failed to load', () => {
    const failed = vi.fn();
    stops.push(browserTab().onLoadFailed(failed));
    window.dispatchEvent(new Event('vite:preloadError'));
    expect(failed).toHaveBeenCalledOnce();
  });

  it('stops hearing failed loads once stopped', () => {
    const failed = vi.fn();
    browserTab().onLoadFailed(failed)();
    window.dispatchEvent(new Event('vite:preloadError'));
    expect(failed).not.toHaveBeenCalled();
  });

  it('is visible only while the document is', () => {
    const state = vi.spyOn(document, 'visibilityState', 'get');
    state.mockReturnValue('hidden');
    expect(browserTab().visible()).toBe(false);
    state.mockReturnValue('visible');
    expect(browserTab().visible()).toBe(true);
  });

  it('takes the note the last page of this tab left, once', () => {
    expect(browserTab().leave('left')).toBe(true);
    expect(browserTab().note).toBe('left');
    expect(browserTab().note).toBeNull();
  });

  it('names the commit the page was built from, and none on a page without one', () => {
    expect(browserTab().tag).toBeNull();
    const script = document.createElement('script');
    script.dataset.websiteId = 'w';
    script.dataset.tag = 'abc1234';
    document.head.append(script);
    expect(browserTab().tag).toBe('abc1234');
  });
});
