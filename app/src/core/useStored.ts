import { useEffect, useRef, useState } from 'react';
import { onStoredChange, readStored, type StorageKey } from './storage';

/** How a value is kept as text; `write` says whether the browser kept it. */
export interface StoredForm<T> {
  read: (raw: string | null) => T;
  write: (key: StorageKey, value: T) => boolean;
}

/**
 * A stored value shared with other tabs, and `change`, which writes the changed value at once
 * and says whether the browser kept it. A value it did not keep stays for this session.
 * Nothing is written before the first change, so text this version cannot read stays put.
 */
export function useStored<T>(key: StorageKey, form: StoredForm<T>): [T, (step: (now: T) => T) => boolean] {
  const [value, setValue] = useState(() => form.read(readStored(key)));
  const latest = useRef(value);

  useEffect(() => onStoredChange(key, () => {
    latest.current = form.read(readStored(key));
    setValue(latest.current);
  }), [key, form]);

  const change = (step: (now: T) => T) => {
    latest.current = step(latest.current);
    setValue(latest.current);
    return form.write(key, latest.current);
  };

  return [value, change];
}
