/** @file One fixed slot with no stack and no timer: a toast library does not fit the size budget for that. */

import { useId, type ReactNode } from 'react';
import { useT } from '../locale/localeContext';
import { IconButton } from './IconButton';

/** How a toast was closed: its close button, or Escape while focus was inside it. */
export type ToastClose = 'button' | 'escape';

const TONE = {
  tip: 'toast-tip',
  note: 'toast-note',
};

/**
 * A card pinned to the top of the screen that blocks nothing: `lead` beside a close button,
 * the content under them. It closes on the button and on Escape while focus is inside, and
 * `onClose` says whether focus was inside and which of the two closed it. The content is
 * drawn by `children`, which is handed the same focus check for answers given inside it.
 */
export function Toast({
  tone,
  role,
  label,
  lead,
  onClose,
  children,
}: {
  tone: keyof typeof TONE;
  role: 'group' | 'status';
  label: string;
  lead: ReactNode;
  onClose: (hadFocus: boolean, how: ToastClose) => void;
  children: (focusInside: () => boolean) => ReactNode;
}) {
  const t = useT();
  const id = useId();
  const focusInside = () => document.getElementById(id)?.contains(document.activeElement) ?? false;
  const close = (how: ToastClose) => onClose(focusInside(), how);
  return (
    <div
      id={id}
      role={role}
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close('escape');
      }}
      className={TONE[tone]}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">{lead}</div>
        <IconButton label={t({ id: 'close' })} onClick={() => close('button')}>×</IconButton>
      </div>
      <div>{children(focusInside)}</div>
    </div>
  );
}
