/** A length of time in milliseconds. */
export type Millis = number & { readonly __brand: 'Millis' };

/** A moment on the wall clock, in milliseconds since the epoch, as `Date.now()` gives it. */
export type Instant = number & { readonly __brand: 'Instant' };

/** `n` milliseconds. */
export const millis = (n: number): Millis => n as Millis;

/** The moment `ms` milliseconds after the epoch. */
export const instant = (ms: number): Instant => ms as Instant;

/** One minute, one hour and one day. */
export const MINUTE = millis(60_000);
export const HOUR = millis(60 * MINUTE);
export const DAY = millis(24 * HOUR);

/** `n` minutes, and `n` days. */
export const minutes = (n: number): Millis => millis(n * MINUTE);
export const days = (n: number): Millis => millis(n * DAY);

/** The moment it is now. */
export const now = (): Instant => instant(Date.now());

/** How long after `earlier` the moment `later` comes. */
export const since = (earlier: Instant, later: Instant): Millis => millis(later - earlier);

/** The moment `wait` after `at`. */
export const after = (at: Instant, wait: Millis): Instant => instant(at + wait);
