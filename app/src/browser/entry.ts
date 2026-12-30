/**
 * What the app keeps in an entry of the browser's history. It comes back with the entry: on a
 * reload, by Back and Forward, in a duplicated tab and in a restored one. A followed link opens an
 * entry without it.
 */
interface Entry {
  /** The note editor is open on this entry, over the page of the one before it. */
  noteEditor?: true;
  /** The converter's session, as the entry left it. */
  session?: string;
}

export function entry(): Entry {
  const state: unknown = history.state;
  return typeof state === 'object' && state !== null ? state : {};
}

/** Keeps `change` in the current entry, and says whether the browser did: Safari refuses many changes in a short time. */
export function keepInEntry(change: Entry): boolean {
  try {
    history.replaceState({ ...entry(), ...change }, '');
    return true;
  } catch {
    return false;
  }
}

/** Empties the current entry. */
export function forgetEntry(): void {
  history.replaceState(null, '');
}
