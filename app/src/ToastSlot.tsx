import { useEffect, useRef, useSyncExternalStore } from 'react';
import { track } from './stats/stats';
import type { Outdated, UpdateCheck } from './browser/update';
import { useSessionKept } from './convert/selection/session';
import { UpdateNotice } from './site/UpdateNotice';
import { ConverterTip } from './tip/ConverterTip';
import { useTipAsked } from './tip/tipNote';
import type { ToastClose } from './ui/Toast';
import { focusedElement, returnFocus } from './ui/focusReturn';

function reloadPage(): void {
  window.location.reload();
}

/**
 * The one toast at the top of the page, for the page's life: the tip ask while one is open
 * (`tips` is false in the editor, which closes it), else the notice of a newer build. It
 * starts the watch for that build and sends the update events: the notice shown, closed or
 * reloaded, the reload that loaded this page, and the first unreadable version file.
 */
export function ToastSlot({
  updates,
  tips,
  files,
  presetsUnsaved,
  onFocusMain,
  reload = reloadPage,
}: {
  updates: UpdateCheck;
  tips: boolean;
  files: boolean;
  presetsUnsaved: boolean;
  onFocusMain: () => void;
  reload?: () => void;
}) {
  useEffect(() => updates.watch(), [updates]);
  const outdated = useSyncExternalStore(updates.subscribe, updates.outdated);
  const unreadable = useSyncExternalStore(updates.subscribe, updates.unreadable);
  const asked = useTipAsked();
  const settingsKept = useSessionKept();
  const shown = tips && asked !== null ? null : outdated;
  const told = useRef<Outdated | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const appliedSent = useRef(false);

  useEffect(() => {
    if (updates.applied === null || appliedSent.current) return;
    appliedSent.current = true;
    track('update-applied', updates.applied);
  }, [updates]);

  useEffect(() => {
    if (unreadable !== null) track('update-check-failed', { why: unreadable });
  }, [unreadable]);

  useEffect(() => {
    if (shown === null || told.current === shown) return;
    if (told.current?.latest !== shown.latest) {
      opener.current = focusedElement();
    }
    told.current = shown;
    track('update-shown', { age: shown.age, failed: shown.failed, files });
  }, [shown, files]);

  const close = (notice: Outdated, hadFocus: boolean, how: ToastClose) => {
    track('update-dismissed', { how, failed: notice.failed, files });
    updates.dismiss();
    if (hadFocus) returnFocus(opener.current, onFocusMain);
  };

  const reloadNow = (notice: Outdated) => {
    const noted = updates.reloading();
    track('update-reloaded', { age: notice.age, failed: notice.failed, files, noted });
    reload();
  };

  return (
    <>
      {tips && <ConverterTip onFocusMain={onFocusMain} />}
      {shown !== null && (
        <UpdateNotice
          outdated={shown}
          files={files}
          presetsUnsaved={presetsUnsaved}
          settingsKept={settingsKept}
          onReload={() => reloadNow(shown)}
          onClose={(hadFocus, how) => close(shown, hadFocus, how)}
        />
      )}
    </>
  );
}
