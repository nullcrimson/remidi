/** The element that has focus now, to give focus back to later; null when nothing that can hold it has it. */
export function focusedElement(): HTMLElement | null {
  return document.activeElement instanceof HTMLElement ? document.activeElement : null;
}

/** Gives focus back after a toast closed with focus inside it: to `opener` while it is still on the page, else through `fallback`. */
export function returnFocus(opener: HTMLElement | null, fallback: () => void): void {
  if (opener?.isConnected) opener.focus();
  else fallback();
}
