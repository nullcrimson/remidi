/** @file A service worker (`vite-plugin-pwa`) would change caching for every visitor to learn of a new build; this asks for one small file. */

import { buildOf, buildTag, publishedBuild, type Build, type Published, type Unreadable } from './build';
import { takeStored, writeStored } from './storage';
import { after, DAY, HOUR, millis, MINUTE, minutes, now, since, type Instant, type Millis } from './time';

const CHECK_EVERY = minutes(30);

/** How long a page had been loaded when a newer build was found: under a minute, an hour, a day, or more. */
export type PageAge = 'minute' | 'hour' | 'day' | 'older';

const AGE_EDGES: readonly (readonly [Millis, PageAge])[] = [[MINUTE, 'minute'], [HOUR, 'hour'], [DAY, 'day']];

function pageAge(loadedFor: Millis): PageAge {
  return AGE_EDGES.find(([edge]) => loadedFor < edge)?.[1] ?? 'older';
}

/** A newer build than the page's: its name, whether a file the page needed failed to load, and the page's age when it was first found. */
export interface Outdated {
  latest: Build;
  failed: boolean;
  age: PageAge;
}

type UpdateState =
  | { kind: 'unchecked' }
  | { kind: 'checked'; at: Instant; outdated: Outdated | null; dismissed: Build | null; unreadable: Unreadable | null };

const UNCHECKED: UpdateState = { kind: 'unchecked' };

const outdatedIn = (state: UpdateState): Outdated | null => (state.kind === 'checked' ? state.outdated : null);
const unreadableIn = (state: UpdateState): Unreadable | null => (state.kind === 'checked' ? state.unreadable : null);

function untilDue(state: UpdateState, at: Instant): Millis {
  return state.kind === 'unchecked' ? millis(0) : since(at, after(state.at, CHECK_EVERY));
}

function standing(was: Outdated | null, next: Outdated): Outdated {
  return was !== null && was.latest === next.latest && was.failed === next.failed && was.age === next.age ? was : next;
}

function checked(state: UpdateState, own: Build, published: Published, failed: boolean, at: Instant, age: PageAge): UpdateState {
  const was = state.kind === 'checked' ? state : null;
  const dismissed = was?.dismissed ?? null;
  const unreadable = was?.unreadable ?? ('unreadable' in published ? published.unreadable : null);
  const prior = was?.outdated ?? null;
  const base = { kind: 'checked', at, dismissed, unreadable } as const;
  if ('unreadable' in published) return { ...base, outdated: prior };
  const latest = published.build;
  if (latest === own) return { ...base, outdated: null };
  const nowFailed = failed || (prior?.failed ?? false);
  if (!nowFailed && latest === dismissed) return { ...base, outdated: null };
  return { ...base, outdated: standing(prior, { latest, failed: nowFailed, age: prior?.age ?? age }) };
}

function dismissed(state: UpdateState): UpdateState {
  return state.kind === 'unchecked' ? state : { ...state, outdated: null, dismissed: state.outdated?.latest ?? state.dismissed };
}

/**
 * What a reload from the notice came to: the commit it left, null when that page had none, and
 * whether it landed on the build it expected, stayed on the same one, or met another; or that
 * the note it left could not be read.
 */
export type Applied = { from: string | null; result: 'landed' | 'same' | 'other' } | { result: 'unreadable' };

interface ReloadNote {
  was: Build;
  to: Build;
  from: string | null;
}

function noteOf(text: string): ReloadNote | null {
  try {
    const note: unknown = JSON.parse(text);
    if (typeof note !== 'object' || note === null || !('was' in note) || !('to' in note) || !('from' in note)) return null;
    const was = buildOf(note.was);
    const to = buildOf(note.to);
    const { from } = note;
    return was !== null && to !== null && (typeof from === 'string' || from === null) ? { was, to, from } : null;
  } catch {
    return null;
  }
}

function applied(text: string | null, own: Build): Applied | null {
  if (text === null) return null;
  const note = noteOf(text);
  if (note === null) return { result: 'unreadable' };
  return { from: note.from, result: own === note.to ? 'landed' : own === note.was ? 'same' : 'other' };
}

/**
 * What the watch needs of its tab: the look at the published build, the reload note the last
 * page left and the way to leave one (saying whether it was kept), the page's commit tag (null when it has none), how long
 * the page has been loaded, the wall clock, whether the tab is on screen, and the moments it
 * comes back into view or fails to load a file.
 */
export interface Tab {
  published: () => Promise<Published>;
  note: string | null;
  leave: (note: string) => boolean;
  tag: string | null;
  loadedFor: () => Millis;
  now: () => Instant;
  visible: () => boolean;
  onWake: (listener: () => void) => () => void;
  onLoadFailed: (listener: () => void) => () => void;
}

/** The tab of a browser page: the version file, the reload note in this tab's session, and the page's own clock and events. */
export function browserTab(): Tab {
  return {
    published: publishedBuild,
    note: takeStored('update', 'session'),
    leave: (note) => writeStored('update', note, 'session'),
    tag: buildTag(),
    loadedFor: () => millis(performance.now()),
    now,
    visible: () => document.visibilityState === 'visible',
    onWake: (listener) => {
      document.addEventListener('visibilitychange', listener);
      window.addEventListener('pageshow', listener);
      return () => {
        document.removeEventListener('visibilitychange', listener);
        window.removeEventListener('pageshow', listener);
      };
    },
    onLoadFailed: (listener) => {
      window.addEventListener('vite:preloadError', listener);
      return () => window.removeEventListener('vite:preloadError', listener);
    },
  };
}

/** A tab's watch for a newer build. */
export interface UpdateCheck {
  /** Starts looking: now, on coming back into view after 30 minutes, every 30 minutes while visible, and at once when a file fails to load; returns the stop function. */
  watch(): () => void;
  /** Looks at once, because a file the page needs did not load. */
  loadFailed(): void;
  /** Calls `listener` when `outdated` or `unreadable` changes; returns the stop function. */
  subscribe(listener: () => void): () => void;
  /** The newer build to tell the visitor about, or null. */
  outdated(): Outdated | null;
  /** Why the first unreadable look was unreadable; null while every look was read. */
  unreadable(): Unreadable | null;
  /** What the reload that loaded this page came to; null when no notice's reload did. */
  applied: Applied | null;
  /** Hides the notice until yet another build is published or a file fails to load. */
  dismiss(): void;
  /** Leaves the note the next page reads, before a reload from the notice; says whether it was kept. */
  reloading(): boolean;
}

/** The watch of a page no build made: it never looks and has nothing to tell. */
export const NO_UPDATES: UpdateCheck = {
  watch: () => () => {},
  loadFailed: () => {},
  subscribe: () => () => {},
  outdated: () => null,
  unreadable: () => null,
  applied: null,
  dismiss: () => {},
  reloading: () => false,
};

/** The watch of a page running `build` in `tab`; a page with no build gets `NO_UPDATES`. */
export function updateCheck(build: Build | null, tab: Tab): UpdateCheck {
  if (build === null) return NO_UPDATES;
  const listeners = new Set<() => void>();
  let state = UNCHECKED;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let watching = false;
  let flight: { failed: boolean } | null = null;

  const settle = (next: UpdateState) => {
    const changed = outdatedIn(next) !== outdatedIn(state) || unreadableIn(next) !== unreadableIn(state);
    state = next;
    if (changed) listeners.forEach((listener) => listener());
  };

  const look = async (failed: boolean) => {
    if (flight !== null) {
      flight.failed ||= failed;
      return;
    }
    const mine = { failed };
    flight = mine;
    const published = await tab.published();
    flight = null;
    settle(checked(state, build, published, mine.failed, tab.now(), pageAge(tab.loadedFor())));
    arm();
  };

  function arm() {
    clearTimeout(timer);
    if (!watching || !tab.visible()) return;
    const wait = untilDue(state, tab.now());
    if (wait <= 0) void look(false);
    else timer = setTimeout(arm, wait);
  }

  const loadFailed = () => void look(true);

  return {
    loadFailed,
    watch() {
      watching = true;
      const stops = [tab.onWake(arm), tab.onLoadFailed(loadFailed)];
      arm();
      return () => {
        watching = false;
        clearTimeout(timer);
        stops.forEach((stop) => stop());
      };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    outdated: () => outdatedIn(state),
    unreadable: () => unreadableIn(state),
    applied: applied(tab.note, build),
    dismiss: () => settle(dismissed(state)),
    reloading() {
      const shown = outdatedIn(state);
      return shown !== null && tab.leave(JSON.stringify({ was: build, to: shown.latest, from: tab.tag } satisfies ReloadNote));
    },
  };
}
