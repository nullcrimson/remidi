import { readStoredStrict, writeStored } from './storage';

/**
 * Keeps entries that could not be read, so no release ever deletes them, and says whether
 * they were kept. An entry already kept, as when the change that set it aside could not be stored
 * and is made again, is not kept twice. A browser that refuses to read what is already kept gets
 * nothing written.
 */
export function quarantine(entries: unknown[]): boolean {
  if (entries.length === 0) return true;
  const before = readStoredStrict('quarantine');
  if (before === 'blocked') return false;
  const at = Date.now();
  const already = kept(before.value, at);
  const same = already.map((entry) => JSON.stringify((entry as { raw?: unknown } | null)?.raw));
  const added = entries.filter((raw) => {
    const found = same.indexOf(JSON.stringify(raw));
    if (found < 0) return true;
    same.splice(found, 1);
    return false;
  });
  if (added.length === 0) return true;
  return writeStored('quarantine', JSON.stringify([...already, ...added.map((raw) => ({ at, raw }))]));
}

function kept(raw: string | null, at: number): unknown[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    void 0;
  }
  return [{ at, raw }];
}
