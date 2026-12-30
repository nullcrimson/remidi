import { useEffect, useRef, useState } from 'react';
import { onStoredChange, readStored, writeStored } from '../browser/storage';
import { track } from '../stats/stats';
import type { EngineSideName } from './usePickingSide';

interface Favorites {
  favorites: Set<string>;
  toggleFavorite: (id: string) => void;
}

function parse(raw: string | null): Set<string> {
  if (!raw) return new Set();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((x): x is string => typeof x === 'string'));
  } catch {
    return new Set();
  }
}

/** The starred engines of one side, shared with other tabs. Nothing is written before the first change, so text this version cannot read stays put. */
export function useFavorites(side: EngineSideName): Favorites {
  const key = `favorites:${side}` as const;
  const [favorites, setFavorites] = useState(() => parse(readStored(key)));
  const latest = useRef(favorites);
  const show = (ids: Set<string>) => {
    latest.current = ids;
    setFavorites(ids);
  };

  useEffect(() => onStoredChange(key, () => show(parse(readStored(key)))), [key]);

  const toggleFavorite = (id: string) => {
    const on = !latest.current.has(id);
    track('engine-starred', { id, on });
    show(new Set(on ? [...latest.current, id] : [...latest.current].filter((other) => other !== id)));
    writeStored(key, JSON.stringify([...latest.current]));
  };

  return { favorites, toggleFavorite };
}
