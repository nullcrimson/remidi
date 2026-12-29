import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { builtEntry, type Published } from '../../src/browser/build';
import { DAY, HOUR, millis, MINUTE, minutes, now } from '../../src/browser/time';
import { updateCheck, type Tab, type UpdateCheck } from '../../src/browser/update';

const OWN = builtEntry('/assets/index-own.js');
const NEWER = builtEntry('/assets/index-newer.js');
const NEWEST = builtEntry('/assets/index-newest.js');
const HALF_HOUR = minutes(30);

const CURRENT: Published = { build: OWN };
const OUT: Published = { build: NEWER };

interface Rig {
  check: UpdateCheck;
  published: ReturnType<typeof vi.fn<Tab['published']>>;
  left: string[];
  answer: (published: Published) => void;
  see: (visible: boolean) => void;
  showAgain: () => void;
  failLoad: () => void;
}

let stops: (() => void)[];

function rig(first: Published = CURRENT, tab: Partial<Tab> = {}): Rig {
  let latest = first;
  let visible = true;
  const left: string[] = [];
  const wakes = new Set<() => void>();
  const failures = new Set<() => void>();
  const listen = (to: Set<() => void>) => (listener: () => void) => {
    to.add(listener);
    return () => to.delete(listener);
  };
  const published = vi.fn<Tab['published']>(() => Promise.resolve(latest));
  const check = updateCheck(OWN, {
    published,
    note: null,
    leave: (note) => left.push(note) > 0,
    tag: 'abc1234',
    loadedFor: () => millis(0),
    now,
    visible: () => visible,
    onWake: listen(wakes),
    onLoadFailed: listen(failures),
    ...tab,
  });
  return {
    check,
    published,
    left,
    answer: (next) => (latest = next),
    see: (shown) => {
      visible = shown;
      wakes.forEach((wake) => wake());
    },
    showAgain: () => wakes.forEach((wake) => wake()),
    failLoad: () => failures.forEach((fail) => fail()),
  };
}

function watching(first: Published = CURRENT, tab: Partial<Tab> = {}): Rig {
  const made = rig(first, tab);
  stops.push(made.check.watch());
  return made;
}

const settle = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => {
  vi.useFakeTimers();
  stops = [];
});

afterEach(() => {
  stops.forEach((stop) => stop());
  vi.useRealTimers();
});

describe('a page no build made', () => {
  it('never looks and has nothing to tell', async () => {
    const published = vi.fn<Tab['published']>();
    const onWake = vi.fn<Tab['onWake']>();
    const check = updateCheck(null, { ...quietTab(), published, onWake, onLoadFailed: onWake });
    stops.push(check.watch());
    await settle();
    expect(published).not.toHaveBeenCalled();
    expect(onWake).not.toHaveBeenCalled();
    expect(check.outdated()).toBeNull();
    expect(check.applied).toBeNull();
  });
});

describe('when a tab looks', () => {
  it('looks once as soon as a visible tab is watched', async () => {
    const { published } = watching();
    await settle();
    expect(published).toHaveBeenCalledTimes(1);
  });

  it('waits for a hidden tab to be seen', async () => {
    const made = rig();
    made.see(false);
    stops.push(made.check.watch());
    await vi.advanceTimersByTimeAsync(2 * HALF_HOUR);
    expect(made.published).not.toHaveBeenCalled();
    made.see(true);
    await settle();
    expect(made.published).toHaveBeenCalledTimes(1);
  });

  it('does not look again when the tab is seen inside the half hour', async () => {
    const { published, see } = watching();
    await settle();
    see(false);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    see(true);
    await settle();
    expect(published).toHaveBeenCalledTimes(1);
  });

  it('looks when the tab is seen after the half hour', async () => {
    const { published, see } = watching();
    await settle();
    see(false);
    await vi.advanceTimersByTimeAsync(HALF_HOUR);
    expect(published).toHaveBeenCalledTimes(1);
    see(true);
    await settle();
    expect(published).toHaveBeenCalledTimes(2);
  });

  it('looks every half hour while it stays on screen', async () => {
    const { published } = watching();
    await settle();
    await vi.advanceTimersByTimeAsync(HALF_HOUR - 1);
    expect(published).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(published).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(HALF_HOUR);
    expect(published).toHaveBeenCalledTimes(3);
  });

  it('does not double a look that is on its way', async () => {
    const { published, showAgain } = watching();
    showAgain();
    showAgain();
    await settle();
    expect(published).toHaveBeenCalledTimes(1);
  });

  it('makes no second look when stopped and watched again', async () => {
    const { check, published } = rig();
    check.watch()();
    stops.push(check.watch());
    await settle();
    stops.push(check.watch());
    await settle();
    expect(published).toHaveBeenCalledTimes(1);
  });

  it('stops looking and listening once stopped', async () => {
    const { check, published, showAgain, failLoad } = rig();
    const stop = check.watch();
    await settle();
    stop();
    await vi.advanceTimersByTimeAsync(2 * HALF_HOUR);
    showAgain();
    failLoad();
    await settle();
    expect(published).toHaveBeenCalledTimes(1);
  });
});

describe('what a look tells', () => {
  it('shows nothing for the build the page runs', async () => {
    const { check } = watching();
    await settle();
    expect(check.outdated()).toBeNull();
  });

  it('shows a newer build with the page age it was found at', async () => {
    const { check } = watching(OUT, { loadedFor: () => millis(5 * MINUTE) });
    await settle();
    expect(check.outdated()).toEqual({ latest: NEWER, failed: false, age: 'hour' });
  });

  it('names the page age by where it falls between a minute, an hour and a day', async () => {
    const ageAt = async (loadedFor: number) => {
      const { check } = watching(OUT, { loadedFor: () => millis(loadedFor) });
      await settle();
      return check.outdated()?.age;
    };
    expect(await ageAt(MINUTE - 1)).toBe('minute');
    expect(await ageAt(MINUTE)).toBe('hour');
    expect(await ageAt(HOUR)).toBe('day');
    expect(await ageAt(DAY)).toBe('older');
  });

  it('keeps the age a notice was first found at when a still newer build comes out', async () => {
    let loadedFor = 0;
    const { check, answer } = watching(OUT, { loadedFor: () => millis(loadedFor) });
    await settle();
    answer({ build: NEWEST });
    loadedFor = 2 * DAY;
    await vi.advanceTimersByTimeAsync(HALF_HOUR);
    expect(check.outdated()).toEqual({ latest: NEWEST, failed: false, age: 'minute' });
  });

  it('takes the notice away when the published build is this page again', async () => {
    const { check, answer } = watching(OUT);
    await settle();
    answer(CURRENT);
    await vi.advanceTimersByTimeAsync(HALF_HOUR);
    expect(check.outdated()).toBeNull();
  });

  it('tells its listeners of a change once, and not of a look that changes nothing', async () => {
    const { check } = watching(OUT);
    const heard = vi.fn();
    check.subscribe(heard);
    await settle();
    await vi.advanceTimersByTimeAsync(HALF_HOUR);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('stops telling a listener that left', async () => {
    const { check } = watching(OUT);
    const heard = vi.fn();
    check.subscribe(heard)();
    await settle();
    expect(heard).not.toHaveBeenCalled();
  });

  it('hides a dismissed build for as long as it is the published one', async () => {
    const { check } = watching(OUT);
    await settle();
    check.dismiss();
    expect(check.outdated()).toBeNull();
    await vi.advanceTimersByTimeAsync(4 * HALF_HOUR);
    expect(check.outdated()).toBeNull();
  });

  it('shows a still newer build after a dismissal', async () => {
    const { check, answer } = watching(OUT);
    await settle();
    check.dismiss();
    answer({ build: NEWEST });
    await vi.advanceTimersByTimeAsync(HALF_HOUR);
    expect(check.outdated()?.latest).toBe(NEWEST);
  });

  it('keeps a shown notice through an unreadable look', async () => {
    const { check, answer } = watching(OUT);
    await settle();
    answer({ unreadable: 'network' });
    await vi.advanceTimersByTimeAsync(HALF_HOUR);
    expect(check.outdated()?.latest).toBe(NEWER);
  });

  it('names why the first unreadable look was unreadable, and keeps that reason', async () => {
    const { check, answer } = watching({ unreadable: 'status' });
    const heard = vi.fn();
    check.subscribe(heard);
    await settle();
    expect(check.unreadable()).toBe('status');
    answer({ unreadable: 'network' });
    await vi.advanceTimersByTimeAsync(HALF_HOUR);
    expect(check.unreadable()).toBe('status');
    expect(heard).toHaveBeenCalledTimes(1);
  });
});

describe('a failed load', () => {
  it('looks at once, whatever the time since the last look', async () => {
    const { check, published, answer, failLoad } = watching();
    await settle();
    answer(OUT);
    failLoad();
    await settle();
    expect(published).toHaveBeenCalledTimes(2);
    expect(check.outdated()).toEqual({ latest: NEWER, failed: true, age: 'minute' });
  });

  it('looks at once when the page itself says a file did not load', async () => {
    const { check, answer } = watching();
    await settle();
    answer(OUT);
    check.loadFailed();
    await settle();
    expect(check.outdated()).toEqual({ latest: NEWER, failed: true, age: 'minute' });
  });

  it('shows nothing when the build is still the published one', async () => {
    const { check, failLoad } = watching();
    failLoad();
    await settle();
    expect(check.outdated()).toBeNull();
  });

  it('marks the look already on its way', async () => {
    const { check, published, failLoad } = watching(OUT);
    failLoad();
    await settle();
    expect(published).toHaveBeenCalledTimes(1);
    expect(check.outdated()?.failed).toBe(true);
  });

  it('brings a dismissed build back', async () => {
    const { check, failLoad } = watching(OUT);
    await settle();
    check.dismiss();
    failLoad();
    await settle();
    expect(check.outdated()).toEqual({ latest: NEWER, failed: true, age: 'minute' });
  });
});

describe('across a reload', () => {
  it('leaves a note the next page reads as the same build here', async () => {
    const { check, left } = watching(OUT);
    await settle();
    check.reloading();
    expect(rig(CURRENT, { note: left[0] }).check.applied).toEqual({ from: 'abc1234', result: 'same' });
  });

  it('leaves a note the newer page reads as landed', async () => {
    const { check, left } = watching(OUT);
    await settle();
    check.reloading();
    const newer = updateCheck(NEWER, { ...quietTab(), note: left[0] });
    expect(newer.applied).toEqual({ from: 'abc1234', result: 'landed' });
  });

  it('names no commit for a page that had none', async () => {
    const { check, left } = watching(OUT, { tag: null });
    await settle();
    check.reloading();
    expect(rig(CURRENT, { note: left[0] }).check.applied).toEqual({ from: null, result: 'same' });
  });

  it('leaves no note when there is nothing newer', async () => {
    const { check, left } = watching();
    await settle();
    check.reloading();
    expect(left).toEqual([]);
  });

  it('has nothing applied without a note', () => {
    expect(rig().check.applied).toBeNull();
  });

  it('leaves a note a page of yet another build reads as other', async () => {
    const { check, left } = watching(OUT);
    await settle();
    check.reloading();
    const newest = updateCheck(NEWEST, { ...quietTab(), note: left[0] });
    expect(newest.applied).toEqual({ from: 'abc1234', result: 'other' });
  });

  it('says the note was kept', async () => {
    const { check } = watching(OUT);
    await settle();
    expect(check.reloading()).toBe(true);
  });

  it('says the note was not kept when the tab refused it', async () => {
    const { check } = watching(OUT, { leave: () => false });
    await settle();
    expect(check.reloading()).toBe(false);
  });

  it('calls a note that is no JSON unreadable', () => {
    expect(rig(CURRENT, { note: 'not json' }).check.applied).toEqual({ result: 'unreadable' });
  });

  it('calls a note of another shape unreadable', () => {
    expect(rig(CURRENT, { note: JSON.stringify({ build: NEWER }) }).check.applied).toEqual({ result: 'unreadable' });
  });
});

function quietTab(): Tab {
  return {
    published: () => Promise.resolve(CURRENT),
    note: null,
    leave: () => true,
    tag: null,
    loadedFor: () => millis(0),
    now,
    visible: () => true,
    onWake: () => () => {},
    onLoadFailed: () => () => {},
  };
}
