import type { useEditedSummary } from '../editor/useEditedSummary';
import type { FocusRef } from '../ui/useFocusIntent';
import type { Remapper } from './useRemapper';
import type { EditFilter } from '../editor/editFilter';
import { namesOf } from '../engine/enginePair';
import { planBreakdown } from './planBreakdown';
import { PlanErrorNotice } from '../editor/PlanErrorNotice';
import { SummaryRow } from './SummaryRow';

/** Once both engines are picked, what the plan does to every drum, its count `muted` while the notice under the pickers speaks about the source. */
export function PlanSummary({
  remapper,
  edited,
  editRef,
  onOpenEditor,
  onRack,
  muted,
}: {
  remapper: Remapper;
  edited: ReturnType<typeof useEditedSummary>;
  editRef: FocusRef;
  onOpenEditor: (from: 'summary', show?: EditFilter) => void;
  onRack: () => void;
  muted: boolean;
}) {
  const { editor, pair } = remapper;
  if (pair === null) return null;
  if (editor.planError !== null) return <PlanErrorNotice error={editor.planError} onReset={editor.reset} />;
  return (
    <SummaryRow
      onEdit={(show) => onOpenEditor('summary', show)}
      onRack={onRack}
      breakdown={planBreakdown(editor.rows, editor.targetDrums, remapper.oct)}
      names={namesOf(remapper.engines, pair)}
      muted={muted}
      editRef={editRef}
      edited={edited.count > 0 ? { ...edited, onReview: () => onOpenEditor('summary', 'changed') } : undefined}
    />
  );
}
