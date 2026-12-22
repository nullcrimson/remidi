import type { EnginePair } from '../src/engine/enginePair';
import type { Advised, Canon, EngineId, Note, PairSetup, PresetName, SourceAdvice } from '../src/engine/midiremap';
import { parsePresetName } from '../src/presets/mappings';

/** `T` with every `Note` written as a plain number, and every `Canon` and `EngineId` as a plain string. */
export type Loose<T> = T extends Note ? number
  : T extends Canon ? string
    : T extends EngineId ? string
      : T extends PresetName ? T
        : T extends (...args: never[]) => unknown ? T
          : T extends ReadonlySet<unknown> | ReadonlyMap<unknown, unknown> | Uint8Array ? T
            : T extends readonly unknown[] ? { [K in keyof T]: Loose<T[K]> }
              : T extends object ? { [K in keyof T as K extends Canon ? string : K extends Note ? number : K]: Loose<T[K]> }
                : T;

/** A test fixture written with plain numbers and strings, typed as the real thing. */
export function typed<T>(fixture: Loose<T>): T {
  return fixture as T;
}

/** The advice for converting from `source` to `target`, written whole: a fixture cannot leave out the pair it is for. */
export function advisedOf(source: string, target: string | null, advice: Loose<SourceAdvice>): Advised {
  return typed<Advised>({ source, target, advice });
}

export const note = (n: number): Note => typed<Note>(n);
export const canon = (key: string): Canon => typed<Canon>(key);
export const engineId = (id: string): EngineId => typed<EngineId>(id);
export const enginePair = (src: string, tgt: string): EnginePair => ({ src: engineId(src), tgt: engineId(tgt) });
export const presetName = (text: string): PresetName => {
  const name = parsePresetName(text);
  if (name === null) throw new Error(`"${text}" is not a preset name`);
  return name;
};

/** How `src` is converted to `tgt` with the app's starting settings and no edits, but for `changes`. */
export const pairSetup = (src: string, tgt: string, changes: Partial<PairSetup> = {}): PairSetup => ({
  pair: enginePair(src, tgt),
  overrides: { edits: {}, srcEdits: {} },
  missing: 'nearest',
  unrecognized: 'remove',
  ...changes,
});
