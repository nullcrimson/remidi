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

const state = (): object => {
  const found: unknown = history.state;
  return typeof found === 'object' && found !== null ? found : {};
};

/** What of ours the current entry holds. */
export function entry(): Entry {
  const { noteEditor, session } = state() as Partial<Record<keyof Entry, unknown>>;
  return { ...(noteEditor === true && { noteEditor }), ...(typeof session === 'string' && { session }) };
}

/** Changes the current entry's state and says whether it took: after many changes in a short time Safari throws, and Chromium changes nothing without a word. */
function changed(next: object | null, took: () => boolean): boolean {
  try {
    history.replaceState(next, '');
    return took();
  } catch {
    return false;
  }
}

/** Keeps `session` in the current entry, and says whether the browser did. */
export const keepInEntry = (session: string): boolean =>
  changed({ ...state(), session }, () => entry().session === session);

/** Empties the current entry, and says whether the browser did. */
export const forgetEntry = (): boolean => changed(null, () => history.state === null);
