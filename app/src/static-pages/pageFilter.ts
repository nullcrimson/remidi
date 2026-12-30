import { knownMark } from './pageMark';
import { send } from '../stats/umami';

/** The pages with a list to filter, as `maps-filtered` names them. */
const FILTER_PAGES = ['index', 'engine', 'drum-maps'] as const;

/** Shows the rows of `list` whose search text holds `text`, and the groups with such a row; says whether there is one. */
function narrow(list: HTMLElement, text: string): boolean {
  list.querySelectorAll<HTMLElement>('[data-q]').forEach((row) => {
    row.hidden = !row.dataset.q?.includes(text);
  });
  const groups = [...list.querySelectorAll<HTMLElement>('[data-group]')];
  groups.forEach((group) => {
    group.hidden = group.querySelector('[data-q]:not([hidden])') === null;
  });
  return groups.some((group) => !group.hidden);
}

/**
 * Wires the `[data-filter]` input of a static page, hidden until then, to the list whose id it
 * names; the line of that id with `-empty` shows when no row is left.
 */
export function runFilterScript(document: Document): void {
  const input = document.querySelector<HTMLInputElement>('input[data-filter]');
  if (input === null) return;
  const id = input.dataset.filter ?? '';
  const list = document.getElementById(id);
  const empty = document.getElementById(`${id}-empty`);
  if (list === null || empty === null) throw new Error(`data-filter="${id}" names no list with an empty line`);
  const page = knownMark(FILTER_PAGES, 'data-page', input.dataset.page, 'page maps-filtered knows');
  const apply = () => {
    empty.hidden = narrow(list, input.value.trim().toLowerCase());
  };
  let reported = false;
  input.hidden = false;
  // A page the browser brings back holds the text typed before, and tells no one.
  window.addEventListener('pageshow', apply);
  input.addEventListener('input', () => {
    if (!reported && input.value.trim() !== '') {
      reported = true;
      send('maps-filtered', { page });
    }
    apply();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || input.value === '') return;
    input.value = '';
    apply();
  });
}
