import { knownMark } from './pageMark';
import { SHARED_HOW, sharePage, type Shared } from '../browser/sharePage';
import { send } from '../stats/umami';

/** The pages that offer to send themselves on, as `page-shared` names them: the converter and the static pages with downloads. */
export const HANDOFF_PAGES = ['converter', 'engine', 'drum-maps', 'pair'] as const;

/** The page a `[data-handoff]` box names, one `page-shared` knows. */
const handoffPage = (kind: string | undefined) => knownMark(HANDOFF_PAGES, 'data-handoff', kind, 'page page-shared knows');

/**
 * Wires the phone line of each `[data-handoff]` box of a static page: its `[data-share]`
 * button sends this page on, then the `[data-shared]` line of the outcome shows, with the
 * page's address in `[data-address]` where it is to be copied by hand, and the event is counted.
 */
export function runHandoffScript(document: Document, nav: Pick<Navigator, 'share' | 'clipboard'>): void {
  document.querySelectorAll<HTMLElement>('[data-handoff]').forEach((box) => {
    const page = handoffPage(box.dataset.handoff);
    const show = (shared: Shared, address: string) => {
      box.querySelectorAll<HTMLElement>('[data-shared]').forEach((line) => {
        line.hidden = line.dataset.shared !== shared;
      });
      box.querySelectorAll('[data-address]').forEach((field) => {
        field.textContent = address;
      });
    };
    box.querySelector('[data-share]')?.addEventListener('click', () => {
      const address = document.URL;
      void sharePage(address, nav).then((shared) => {
        show(shared, address);
        const how = SHARED_HOW[shared];
        if (how !== null) send('page-shared', { page, how });
      });
    });
  });
}
