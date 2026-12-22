import type { Editor } from '../src/editor/useEditor';
import type { Pick as EditorPick } from '../src/editor/overlay';

/** The target picker the editor has open; fails the test when it is not that one. */
export function shownTgtPick({ overlay }: Pick<Editor, 'overlay'>): EditorPick {
  if (overlay?.kind !== 'tgt') throw new Error('no target picker is open');
  return overlay;
}

/** The source picker the editor has open; fails the test when it is not that one. */
export function shownSrcPick({ overlay }: Pick<Editor, 'overlay'>): EditorPick {
  if (overlay?.kind !== 'src') throw new Error('no source picker is open');
  return overlay;
}
