import '@testing-library/jest-dom/vitest';
import { beforeEach } from 'vitest';

beforeEach(() => {
  localStorage.clear();
  history.replaceState(null, '');
});

class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
HTMLElement.prototype.showPopover ??= function showPopover() {};
HTMLElement.prototype.hidePopover ??= function hidePopover() {};
Element.prototype.scrollIntoView ??= function scrollIntoView() {};

globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

const closedPopovers = document.createElement('style');
closedPopovers.textContent = `
  [popover]:not(:popover-open) { display: none; }
  details:not([open]) > :not(summary) { display: none; }
`;
document.head.append(closedPopovers);

const inertOutOfReach = document.createElement('style');
inertOutOfReach.textContent = '[inert] { visibility: hidden; }';
document.head.append(inertOutOfReach);
