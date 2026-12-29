/**
 * Calls `left` each time the page goes away: closed, reloaded or put away by the browser, which can
 * bring it back. Returns the stop function.
 */
export function onPageLeft(left: () => void): () => void {
  window.addEventListener('pagehide', left);
  return () => window.removeEventListener('pagehide', left);
}
