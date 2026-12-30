import { withoutMidExtension, type LoadedFile } from '../../setup/files';

/** A file list after an add: the files, the listed names a new file took over, and every name added. */
interface Merged {
  files: LoadedFile[];
  replaced: string[];
  fresh: ReadonlySet<string>;
}

/** `incoming` by name; one that shares its name with an earlier one, as from another folder, is numbered: `beat-2.mid`, or the next number no file has, `listed` ones too. */
function byName(incoming: LoadedFile[], listed: ReadonlySet<string>): Map<string, LoadedFile> {
  const given = new Set([...listed, ...incoming.map((f) => f.name)]);
  const named = new Map<string, LoadedFile>();
  for (const f of incoming) {
    const stem = withoutMidExtension(f.name);
    let name = f.name;
    for (let n = 2; named.has(name) || (name !== f.name && given.has(name)); n += 1) name = `${stem}-${n}${f.name.slice(stem.length)}`;
    named.set(name, { ...f, name });
  }
  return named;
}

/**
 * `files` with `incoming` added: a file under a listed name takes the listed file's place, any
 * other is appended. Null when nothing came in.
 */
export function mergedFiles(files: LoadedFile[], incoming: LoadedFile[]): Merged | null {
  const listed = new Set(files.map((f) => f.name));
  const fresh = byName(incoming, listed);
  if (fresh.size === 0) return null;
  return {
    files: [...files.map((f) => fresh.get(f.name) ?? f), ...[...fresh.values()].filter((f) => !listed.has(f.name))],
    replaced: files.filter((f) => fresh.has(f.name)).map((f) => f.name),
    fresh: new Set(fresh.keys()),
  };
}
