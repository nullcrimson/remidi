import { describe, expect, it } from 'vitest';
import { screenOf, step, type Screen } from '../../../src/convert/selection/screen';
import { EMPTY_SESSION } from '../../../src/convert/selection/session';
import type { Overlay } from '../../../src/editor/overlay';
import { knownEdits } from '../../../src/setup/overrides';
import { canon, engineId, note, typed } from '../../typed';

const restored = screenOf({ ...EMPTY_SESSION, src: engineId('ggd_invasion'), tgt: engineId('ezdrummer') });
const picker = typed<Overlay>({ kind: 'tgt', canon: 'kick.main', octIndex: 3 });
const notice = typed<Overlay>({ kind: 'notice', canon: 'kick.main', note: 24, from: 'Snare' });
const showing = (overlay: Overlay): Screen => ({ ...restored, overlay });

describe('the screen', () => {
  it('starts with the source restored from the session', () => {
    expect(restored.setup.src).toEqual({ id: 'ggd_invasion', via: 'restored' });
  });

  it('closes an open picker when a mapping is loaded', () => {
    const known = knownEdits({ edits: {}, srcEdits: {} }, new Map());
    const next = step(showing(picker), { of: 'setup', event: { type: 'loadMapping', src: engineId('a'), tgt: engineId('b'), presetId: 'p1', known } });
    expect(next.overlay).toBeNull();
  });

  it('replaces the notice when a picker opens', () => {
    expect(step(showing(notice), { of: 'overlay', event: { type: 'show', overlay: picker } }).overlay).toBe(picker);
  });

  it('keeps an open picker but not a notice when a note is assigned', () => {
    const unassign = { of: 'setup', event: { type: 'unassign', note: note(24), layout: new Map() } } as const;
    expect([step(showing(picker), unassign).overlay, step(showing(notice), unassign).overlay]).toEqual([picker, null]);
  });

  it('keeps an open picker when the editor closes, for the browser’s Forward', () => {
    const editing = step(showing(picker), { of: 'view', event: { type: 'openEditor', show: 'all', assigning: null } });
    const left = step(editing, { of: 'view', event: { type: 'closeEditor' } });
    expect([left.view.kind, left.overlay]).toEqual(['convert', picker]);
  });

  it('has the open editor follow a change of engines, and closes it when one goes', () => {
    const editing = step(restored, { of: 'view', event: { type: 'openEditor', show: 'all', assigning: null } });
    const swapped = step(editing, { of: 'setup', event: { type: 'swap', via: 'picked' } });
    expect(swapped.view).toMatchObject({ kind: 'edit', pair: { src: 'ezdrummer', tgt: 'ggd_invasion' } });
    expect(step(editing, { of: 'setup', event: { type: 'preselect', src: null, tgt: null } }).view.kind).toBe('convert');
  });

  it('opens a preset for editing with the preset’s own edits as the ones it started from', () => {
    const kick = canon('kick.main');
    const known = knownEdits({ edits: { 'kick.main': note(40) }, srcEdits: {} }, new Map([['kick.main', kick]]));
    const loaded = step(restored, { of: 'setup', event: { type: 'loadMapping', src: engineId('a'), tgt: engineId('b'), presetId: 'p1', known } });
    const editing = step(loaded, { of: 'view', event: { type: 'openEditor', show: 'all', assigning: null } });
    const edited = step(editing, { of: 'setup', event: { type: 'setTarget', canon: kick, note: note(41), defaultNote: null } });
    expect(edited.view).toMatchObject({ kind: 'edit', opening: { edits: { 'kick.main': 40 }, srcEdits: {} } });
  });
});
