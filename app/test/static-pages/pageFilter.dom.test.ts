import { beforeEach, describe, expect, it } from 'vitest';
import { runFilterScript } from '../../src/static-pages/pageFilter';
import { fakeUmami } from '../umami';

const FIXTURE = `
  <input type="search" hidden data-filter="engines" data-page="index">
  <div id="engines"><section data-group><a data-q="ezdrummer">EZdrummer</a><a data-q="superior">Superior</a></section></div>
  <p id="engines-empty" hidden></p>`;

function type(text: string) {
  const input = document.querySelector<HTMLInputElement>('input[data-filter]');
  if (input === null) throw new Error('no filter input in the fixture');
  input.value = text;
  input.dispatchEvent(new Event('input'));
}

describe('the list filter of the static pages', () => {
  const umami = fakeUmami();

  beforeEach(() => {
    document.body.innerHTML = FIXTURE;
    runFilterScript(document);
  });

  it('sends maps-filtered with the page of the input for the first text typed', () => {
    type('ez');
    expect(umami).toHaveBeenCalledWith('maps-filtered', { page: 'index' });
  });

  it('sends maps-filtered once however many times the input changes', () => {
    type('e');
    type('ez');
    expect(umami).toHaveBeenCalledOnce();
  });

  it('filters by the text the browser brought back with the page, and sends nothing for it', () => {
    document.querySelector<HTMLInputElement>('input[data-filter]')!.value = 'superior';
    window.dispatchEvent(new Event('pageshow'));
    expect([...document.querySelectorAll<HTMLElement>('[data-q]')].filter((row) => !row.hidden).map((row) => row.textContent)).toEqual(['Superior']);
    expect(umami).not.toHaveBeenCalled();
  });

  it('sends nothing for a blank input', () => {
    type('   ');
    expect(umami).not.toHaveBeenCalled();
  });
});
