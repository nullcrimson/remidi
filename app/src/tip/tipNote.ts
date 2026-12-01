import { useSyncExternalStore } from 'react';
import { track } from '../core/stats';
import type { ConverterDownload } from '../core/umami';
import type { UpdateCheck } from '../core/update';
import { focusedElement } from '../ui/focusReturn';
import { askAfterDownload } from './tipAsk';

/** A tip ask on screen: the element that had focus when the download raised it, to take focus back on close. */
export interface TipAsked {
  opener: HTMLElement | null;
}

let asked: TipAsked | null = null;
const listeners = new Set<() => void>();

function publish(next: TipAsked | null): void {
  asked = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Counts a download the visitor keeps from the converter and, when `askAfterDownload` says so,
 * puts the tip ask on screen and counts it once, naming the download that raised it. While
 * `updates` knows a newer build, the update notice has the slot: the download is neither
 * counted nor asked after.
 */
export function noteDownload(after: ConverterDownload, updates: UpdateCheck): void {
  if (updates.outdated() !== null || !askAfterDownload()) return;
  track('tip-asked', { site: 'converter', after });
  publish({ opener: focusedElement() });
}

/** Takes the tip ask off the screen. */
export function closeTipAsk(): void {
  publish(null);
}

/** The tip ask on screen, or null. */
export function useTipAsked(): TipAsked | null {
  return useSyncExternalStore(subscribe, () => asked);
}
