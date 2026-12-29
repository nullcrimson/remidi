import type { WasmError } from '@wasm';
import type { Message } from '../generated/i18n';

/** The WASM module could not load. */
interface LoadError {
  kind: 'wasmUnavailable';
  detail: string;
}

/** A call into the WASM module failed, or the module did not load for it; `error` says how. */
export class WasmCallError extends Error {
  constructor(readonly error: WasmError | LoadError) {
    super(`${error.kind}: ${'detail' in error ? error.detail : `${error.role} ${error.id}`}`);
    this.name = 'WasmCallError';
  }
}

/** Every error the app shows: a WASM call's error, the module failing to load, or a file converted before its drum parts were picked. */
export type AppError = WasmError | LoadError | { kind: 'needsParts' };

const KINDS = {
  unknownEngine: true,
  badOverrides: true,
  badMissing: true,
  badMidi: true,
  noSuchPart: true,
  badPreset: true,
  internal: true,
  wasmUnavailable: true,
} as const satisfies Record<(WasmError | LoadError)['kind'], true>;

/** Whether `err` is one of these errors, as the module throws it or a worker passes it on. */
export function isWasmError(err: unknown): err is WasmError | LoadError {
  return typeof err === 'object' && err !== null && 'kind' in err && Object.prototype.hasOwnProperty.call(KINDS, String(err.kind));
}

/** The one conversion from anything caught into an `AppError`. */
export function toAppError(err: unknown): AppError {
  if (err instanceof WasmCallError) return err.error;
  if (isWasmError(err)) return err;
  return { kind: 'internal', detail: err instanceof Error ? err.message : String(err) };
}

/** The WASM module could not load; `err` is why. */
export function wasmUnavailable(err: unknown): LoadError {
  return { kind: 'wasmUnavailable', detail: err instanceof Error ? err.message : String(err) };
}

export function errorMessage(e: AppError): Message {
  switch (e.kind) {
    case 'unknownEngine': return { id: 'error-unknown-engine', args: { role: e.role, id: e.id } };
    case 'badMidi': return { id: 'error-bad-midi' };
    case 'noSuchPart': return { id: 'error-no-such-part' };
    case 'badPreset': return { id: 'error-bad-preset' };
    case 'badOverrides': return { id: 'error-bad-overrides' };
    case 'badMissing': return { id: 'error-bad-missing' };
    case 'internal': return { id: 'error-internal' };
    case 'wasmUnavailable': return { id: 'error-wasm-unavailable' };
    case 'needsParts': return { id: 'error-needs-parts' };
  }
}

const REASONS = {
  badMidi: 'unreadable',
  needsParts: 'parts',
  noSuchPart: 'parts',
  unknownEngine: 'other',
  badPreset: 'other',
  badOverrides: 'other',
  badMissing: 'other',
  internal: 'other',
  wasmUnavailable: 'other',
} as const satisfies Record<AppError['kind'], 'unreadable' | 'parts' | 'other'>;

/** The word a failed file's chip shows for why `e` failed it: a file not read, drum parts not picked, or anything else. */
export function errorReason(e: AppError): (typeof REASONS)[AppError['kind']] {
  return REASONS[e.kind];
}

/** How many of `errors` there are of each kind an event names, in the order the kinds first appear. */
export function kindCounts(errors: AppError[]): [AppError['kind'], number][] {
  const counts = new Map<AppError['kind'], number>();
  for (const error of errors) counts.set(error.kind, (counts.get(error.kind) ?? 0) + 1);
  return [...counts];
}

/** The untranslated technical cause, when there is one. */
export function errorDetail(e: AppError): string | null {
  return 'detail' in e ? e.detail : null;
}
