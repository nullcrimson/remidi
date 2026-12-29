import { useEffect } from 'react';
import type { Remapper } from './useRemapper';
import { onPageLeft } from '../browser/pageLeft';
import { track } from '../stats/stats';
import type { Assigning } from '../editor/assigning';
import type { EditFilter } from '../editor/editFilter';
import type { CloseHow } from '../editor/editorTally';
import { useEditorHistory } from '../editor/useEditorHistory';
import type { FocusTarget } from './focusTarget';

/** Where the editor is opened from. */
type EditorSource = 'summary' | 'missing' | 'report' | 'done' | 'preset' | 'history';

/**
 * Opening and closing the note editor as one session: the event of each, the session's tally,
 * the view, the browser's Back and Forward, and focus back on the edit link at the end.
 */
export function useEditorSession(remapper: Remapper, request: (target: FocusTarget) => void) {
  const { editor, view, pair } = remapper;
  const open = (from: EditorSource, show: EditFilter = 'all', assigning: Assigning | null = null) => {
    track('editor-opened', { show, from });
    editor.beginSession();
    remapper.openEditor(show, assigning);
  };
  const { endSession } = editor;
  useEffect(() => {
    if (view.kind !== 'edit') return;
    return onPageLeft(() => endSession('left', view.opening));
  }, [view, endSession]);
  const close = (how: CloseHow) => {
    if (view.kind === 'edit') editor.endSession(how, view.opening);
    remapper.closeEditor();
    request('editLink');
  };
  useEditorHistory(view.kind === 'edit', { canOpen: pair !== null, open: () => open('history'), close: () => close('history') });
  return { open, close };
}
