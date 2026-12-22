import type { EngineNames } from '../engine/enginePair';
import { useT } from '../locale/localeContext';
import type { FocusRef } from '../ui/useFocusIntent';
import type { EditFilter } from '../editor/editFilter';
import { matchedOf, totalOf, type PlanBreakdown } from './planBreakdown';
import { wholeOf } from './source/sourceWords';
import { EditedChip, type EditedState } from '../editor/EditedChip';
import { InfoPopover } from '../ui/InfoPopover';
import { textAction } from '../ui/styles';
import { TextButton } from '../ui/TextButton';
import { Tooltip, TooltipBody } from '../ui/Tooltip';
import { Rich } from '../ui/Rich';

export function SummaryRow({
  onEdit,
  onRack,
  editRef,
  edited,
  breakdown,
  names,
  muted = false,
}: {
  onEdit: (show?: EditFilter) => void;
  onRack: () => void;
  editRef?: FocusRef;
  edited?: EditedState;
  breakdown: PlanBreakdown;
  names: EngineNames;
  muted?: boolean;
}) {
  const t = useT();
  const matched = matchedOf(breakdown);
  const total = totalOf(breakdown);
  const { moved } = breakdown;
  const summary = (
    <Rich
      id="summary-matched"
      args={{ coverage: wholeOf(matched, total), total, moved, source: names.source, target: names.target }}
      slots={{ matched: (
        <span className={`
          font-semibold
          ${muted ? 'text-t4' : 'text-accent'}
        `}
        >{matched}
        </span>
      ) }}
    />
  );
  return (
    <div className="
      flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-panel
      bg-inset px-4 py-3
    "
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-ui text-t4">
          <InfoPopover label={summary}>
            <BreakdownDetail breakdown={breakdown} names={names} onEdit={onEdit} />
          </InfoPopover>
        </span>
        {edited && <EditedChip {...edited} />}
      </div>
      <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Tooltip
          content={(
            <TooltipBody title={t({ id: 'summary-edit-tip-title' })}>
              {t({ id: 'summary-edit-tip' })}
            </TooltipBody>
          )}
        >
          <button
            ref={editRef}
            type="button"
            onClick={() => onEdit()}
            className={`
              whitespace-nowrap
              ${textAction('link')}
            `}
          >
            <span aria-hidden="true">✎</span>
            <span>{t({ id: 'summary-edit' })}</span>
          </button>
        </Tooltip>
        <Tooltip
          content={(
            <TooltipBody title={t({ id: 'summary-rack-tip-title' })}>
              {t({ id: 'summary-rack-tip', args: { source: names.source, target: names.target } })}
            </TooltipBody>
          )}
        >
          <button
            type="button"
            onClick={onRack}
            aria-label={t({ id: 'summary-rack-label', args: { source: names.source, target: names.target } })}
            className={`
              whitespace-nowrap
              ${textAction()}
            `}
          >
            <span aria-hidden="true">↓</span>
            <span>{t({ id: 'summary-rack' })}</span>
          </button>
        </Tooltip>
      </span>
    </div>
  );
}

function BreakdownDetail({
  breakdown,
  names,
  onEdit,
}: {
  breakdown: PlanBreakdown;
  names: EngineNames;
  onEdit: (show: EditFilter) => void;
}) {
  const t = useT();
  const { moved, same, variant, swapped, dropped, unplayed } = breakdown;
  const total = totalOf(breakdown);
  const groups = [
    { count: moved, label: t({ id: 'summary-detail-moved' }), reason: '', names: [] },
    { count: same, label: t({ id: 'summary-detail-same' }), reason: t({ id: 'summary-reason-same' }), names: [] },
    {
      count: variant.length,
      label: t({ id: 'summary-detail-variant' }),
      reason: t({ id: 'summary-reason-variant', args: { target: names.target } }),
      names: variant.map((s) => `${s.drum} → ${s.now}`),
    },
    {
      count: swapped.length,
      label: t({ id: 'summary-detail-swapped' }),
      reason: t({ id: 'summary-reason-swapped', args: { target: names.target } }),
      names: swapped.map((s) => `${s.drum} → ${s.now}`),
    },
    {
      count: dropped.length,
      label: t({ id: 'summary-detail-dropped' }),
      reason: t({ id: 'summary-reason-dropped', args: { target: names.target } }),
      names: dropped,
    },
    {
      count: unplayed,
      label: t({ id: 'summary-detail-unplayed' }),
      reason: t({ id: 'summary-reason-unplayed', args: { source: names.source } }),
      names: [],
    },
  ].filter((g) => g.count > 0);
  const issues = variant.length + swapped.length + dropped.length > 0;
  return (
    <>
      <p className="font-semibold text-t1">{t({ id: 'summary-detail-heading', args: { total } })}</p>
      <ul className="flex flex-col gap-1">
        {groups.map((g) => (
          <li key={g.label} className="grid grid-cols-[3ch_1fr] gap-x-2">
            <span className="text-right font-mono text-accent">{g.count}</span>
            {g.names.length > 0
              ? (
                  <details>
                    <summary className="
                      cursor-pointer text-t2
                      marker:text-t4
                    "
                    >
                      <span>{g.label}</span>
                      <span className="block text-t3 italic">{g.reason}</span>
                    </summary>
                    {g.names.map((name) => (
                      <span key={name} className="block text-t4">{name}</span>
                    ))}
                  </details>
                )
              : (
                  <>
                    <span className="text-t2">{g.label}</span>
                    {g.reason !== '' && (
                      <span className="col-start-2 text-t3 italic">{g.reason}
                      </span>
                    )}
                  </>
                )}
          </li>
        ))}
      </ul>
      <TextButton tone="link" onClick={() => onEdit(issues ? 'issues' : 'all')}>{t({ id: 'detail-edit' })}</TextButton>
    </>
  );
}
