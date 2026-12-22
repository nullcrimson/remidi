import { track } from '../stats/stats';
import { writeStored } from '../browser/storage';
import { useStored, type StoredForm } from '../browser/useStored';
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

const STARRED: StoredForm<Set<string>> = {
  read: parse,
  write: (key, ids) => writeStored(key, JSON.stringify([...ids])),
};

export function useFavorites(scope: EngineSideName): Favorites {
  const [favorites, change] = useStored(`favorites:${scope}`, STARRED);

  const toggleFavorite = (id: string) => {
    track('engine-starred', { id, on: !favorites.has(id) });
    change((now) => (now.has(id) ? new Set([...now].filter((other) => other !== id)) : new Set([...now, id])));
  };

  return { favorites, toggleFavorite };
}
