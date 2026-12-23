import type { Message } from '../generated/i18n';
import type { AppError } from '../engine/errors';

/** A line of the status notice: a message, a file that failed to import and why, or why a rack could not be made. */
export type NoticeLine = { message: Message } | { failed: string; error: AppError } | { rackFailed: AppError };
