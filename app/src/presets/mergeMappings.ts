import { sameEdits } from '../setup/overrides';
import { sortByRecent, uniqueName, type SavedMapping } from './mappings';

/** The merged presets, and the copy each version of this tab's became, by that version. */
export interface Merged {
  mappings: SavedMapping[];
  copies: Map<SavedMapping, SavedMapping>;
}

/** Whether two versions of a preset are the same. */
export function sameMapping(a: SavedMapping, b: SavedMapping): boolean {
  return a.name === b.name && a.src === b.src && a.tgt === b.tgt && a.updatedAt === b.updatedAt && sameEdits(a, b);
}

const byId = (mappings: SavedMapping[]) => new Map(mappings.map((m) => [m.id, m]));

/** Whether two lists hold the same presets, in whatever order. */
export function sameMappings(a: SavedMapping[], b: SavedMapping[]): boolean {
  const others = byId(b);
  return a.length === b.length && a.every((m) => {
    const other = others.get(m.id);
    return other !== undefined && sameMapping(m, other);
  });
}

/** `m` as a preset of its own beside `others`. */
export function copyBeside(m: SavedMapping, others: SavedMapping[]): SavedMapping {
  return { ...m, id: crypto.randomUUID(), name: uniqueName(m.name, others.map((other) => other.name)) };
}

/**
 * Joins what this tab (`mine`) and the others (`theirs`) made of the presets both started from
 * (`base`). A preset only one side changed is as that side left it; one both changed stays as
 * the others left it, and this tab's version becomes a copy. One that a side deleted goes, unless
 * the other changed it. The list may pass the cap: nothing is dropped to fit.
 */
export function mergeMappings(base: SavedMapping[], mine: SavedMapping[], theirs: SavedMapping[]): Merged {
  const before = byId(base);
  const others = byId(theirs);
  const ours = byId(mine);
  const changed = (m: SavedMapping) => {
    const was = before.get(m.id);
    return was === undefined || !sameMapping(m, was);
  };
  const mappings = theirs.filter((m) => ours.has(m.id) || changed(m));
  const added: SavedMapping[] = [];
  const copies = new Map<SavedMapping, SavedMapping>();
  for (const m of mine) {
    const other = others.get(m.id);
    if (!changed(m) || (other !== undefined && sameMapping(m, other))) continue;
    if (other === undefined) {
      added.push(m);
    } else if (!changed(other)) {
      mappings[mappings.indexOf(other)] = m;
    } else {
      const copy = copyBeside(m, [...added, ...mappings]);
      copies.set(m, copy);
      added.push(copy);
    }
  }
  return { mappings: sortByRecent([...added, ...mappings]), copies };
}
