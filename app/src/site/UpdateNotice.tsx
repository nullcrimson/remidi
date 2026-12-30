import type { ToastClose } from '../ui/Toast';
import type { Outdated } from '../browser/update';
import { useT } from '../locale/localeContext';
import { Button } from '../ui/Button';
import { Toast } from '../ui/Toast';

/**
 * The notice that a newer build than this tab's is out, pinned in the toast slot. It says what
 * a reload costs: the files added, presets this visit could not store, and, when the browser
 * kept the settings, that they and the saved presets stay. It draws and sends nothing; `onReload` and
 * `onClose` do.
 */
export function UpdateNotice({
  outdated,
  files,
  presetsUnsaved,
  settingsKept,
  onReload,
  onClose,
}: {
  outdated: Outdated;
  files: boolean;
  presetsUnsaved: boolean;
  settingsKept: boolean;
  onReload: () => void;
  onClose: (hadFocus: boolean, how: ToastClose) => void;
}) {
  const t = useT();
  const loss = [
    ...(files ? [t({ id: 'update-loss' })] : []),
    ...(presetsUnsaved ? [t({ id: 'update-loss-presets' })] : []),
    ...(files && settingsKept && !presetsUnsaved ? [t({ id: 'update-keeps' })] : []),
  ];
  return (
    <Toast
      tone="note"
      role="status"
      label={t({ id: 'update-region' })}
      lead={(
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            aria-hidden
            className="mt-0.5 text-body leading-none text-accent"
          >↻
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-ui/relaxed text-t2">{t({ id: outdated.failed ? 'update-needed' : 'update-ready' })}</p>
            {loss.length > 0 && <p className="text-ui/relaxed text-t4">{loss.join(' ')}</p>}
          </div>
        </div>
      )}
      onClose={onClose}
    >
      {() => <Button variant="secondary" size="sm" onClick={onReload}>{t({ id: 'update-reload' })}</Button>}
    </Toast>
  );
}
