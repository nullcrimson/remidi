import { EDITOR_START, editorReducer, type EditorAction, type EditorState } from '../../editor/editorState';
import type { SelectionEvent } from '../../setup/selection';
import { setupOf, type Asked, type ConvertSetup } from './convertSetup';
import type { Session } from './session';
import { chosenOf, selectionOf, selectionReducer, type Selection, type SelectionAction } from './selectionState';

/** The converter's screen: what is being converted and the view on show, and the note edits with what the editor shows over its rows. */
export interface Screen {
  selection: Selection;
  editor: EditorState;
}

/** A change to the screen: one of what is converted, which the note edits answer to as well, or one of the view or of the editor alone. */
export type ScreenEvent
  = | { of: 'setup'; event: SelectionEvent }
    | { of: 'view'; event: Exclude<SelectionAction, SelectionEvent> }
    | { of: 'editor'; event: EditorEvent };

/** A change the note editor makes. */
export type EditorEvent = Exclude<EditorAction, SelectionEvent>;

/** The screen a restored session starts on; its edits wait for the vocabulary that checks them. */
export function screenOf(session: Session): Screen {
  return { selection: selectionOf(session), editor: EDITOR_START };
}

/** The screen after a change. */
export function step(screen: Screen, { of, event }: ScreenEvent): Screen {
  switch (of) {
    case 'setup':
      return { selection: selectionReducer(screen.selection, event), editor: editorReducer(screen.editor, event) };
    case 'view':
      return { ...screen, selection: selectionReducer(screen.selection, event) };
    case 'editor':
      return { ...screen, editor: editorReducer(screen.editor, event) };
  }
}

/** The setup `screen` converts, once both of its engines are chosen. */
export function setupOn({ selection, editor: { edits, srcEdits } }: Screen, asked: Asked): ConvertSetup | null {
  const chosen = chosenOf(selection);
  return chosen === null ? null : setupOf(chosen, { edits, srcEdits }, asked);
}
