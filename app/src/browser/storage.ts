const PREFIX = 'midiremap:';

/** The closed set of things this app keeps in the browser's storage. */
export type StorageKey = 'session' | 'missing' | 'mappings' | 'quarantine' | 'locale' | 'locale-offer' | 'tip' | 'update' | `favorites:${'from' | 'to'}`;

/** The name a key is stored under; every one starts with `midiremap:`. */
export const storedName = (key: StorageKey): string => PREFIX + key;

/** Where a value is kept: for good (`local`), or for this tab until it closes (`session`). */
export type StorageArea = 'local' | 'session';

const areaOf = (area: StorageArea): Storage => (area === 'local' ? localStorage : sessionStorage);

/** What a read found: the browser refused it, or the value, null when nothing is stored. */
type StoredRead = 'blocked' | { value: string | null };

/** Reads a value and tells a blocked storage from an empty one. */
export function readStoredStrict(key: StorageKey, area: StorageArea = 'local'): StoredRead {
  try {
    return { value: areaOf(area).getItem(storedName(key)) };
  } catch {
    return 'blocked';
  }
}

/** A saved value, or null when there is none or storage is blocked. */
export function readStored(key: StorageKey, area: StorageArea = 'local'): string | null {
  const read = readStoredStrict(key, area);
  return read === 'blocked' ? null : read.value;
}

/** Saves a value and says whether it was saved; a blocked or full storage leaves it unsaved. */
export function writeStored(key: StorageKey, value: string, area: StorageArea = 'local'): boolean {
  try {
    areaOf(area).setItem(storedName(key), value);
    return true;
  } catch {
    return false;
  }
}

/** Removes a value; blocked storage leaves it. */
export function removeStored(key: StorageKey, area: StorageArea = 'local'): void {
  try {
    areaOf(area).removeItem(storedName(key));
  } catch {
    void 0;
  }
}

/** Reads a value and removes it, so it is read once: null when there is none or storage is blocked. */
export function takeStored(key: StorageKey, area: StorageArea = 'local'): string | null {
  const value = readStored(key, area);
  removeStored(key, area);
  return value;
}

/** Removes everything this app stored, and nothing else in the same storage. */
export function clearStored(): void {
  try {
    const names = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
    for (const name of names) if (name?.startsWith(PREFIX)) localStorage.removeItem(name);
  } catch {
    void 0;
  }
}

/**
 * Calls `changed` when another tab changes this key or clears the storage, and when the browser
 * brings back a page it had put away, which heard of no change meanwhile; returns the stop function.
 */
export function onStoredChange(key: StorageKey, changed: () => void): () => void {
  const listener = (e: StorageEvent) => {
    if (e.key === storedName(key) || e.key === null) changed();
  };
  const back = (e: PageTransitionEvent) => {
    if (e.persisted) changed();
  };
  window.addEventListener('storage', listener);
  window.addEventListener('pageshow', back);
  return () => {
    window.removeEventListener('storage', listener);
    window.removeEventListener('pageshow', back);
  };
}
