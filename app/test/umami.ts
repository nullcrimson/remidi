import { afterEach, beforeEach, vi, type Mock } from 'vitest';

type Track = NonNullable<Window['umami']>['track'];

/** Installs a fake Umami on the page for each test and returns its `track`. */
export function fakeUmami(): Mock<Track> {
  const track = vi.fn<Track>();
  beforeEach(() => {
    track.mockClear();
    window.umami = { track };
  });
  afterEach(() => {
    delete window.umami;
  });
  return track;
}

/**
 * What a walk through the app asks after each step: every event sent since it asked last, in
 * order, so that one sent twice, or beside another, shows as well as one that is missing.
 */
export function sentBy(umami: Mock<Track>): () => Parameters<Track>[] {
  return () => umami.mock.calls.splice(0);
}
