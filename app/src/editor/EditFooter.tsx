import type { ReactElement } from 'react';
import { useT } from '../locale/localeContext';
import { PresetsNotice } from '../presets/PresetsNotice';
import { Button } from '../ui/Button';
import { TextButton } from '../ui/TextButton';

/** The editor's sticky footer: what storage or a drop has to say, change count, Reset all, save as preset, Done. */
export function EditFooter({
  changes,
  onResetAll,
  savePreset,
  presetsUnsaved,
  notice,
  onDone,
}: {
  changes: number;
  onResetAll: () => void;
  savePreset: ReactElement;
  presetsUnsaved: boolean;
  notice: ReactElement | false;
  onDone: () => void;
}) {
  const t = useT();
  return (
    <section
      aria-label={t({ id: 'edit-actions' })}
      className="
        sticky bottom-0 z-10 flex flex-wrap items-center gap-x-4 gap-y-2
        border-t border-hairline bg-card/95 px-5 py-3 backdrop-blur-sm
        sm:px-[30px]
      "
    >
      {presetsUnsaved && (
        <div className="w-full">
          <PresetsNotice id="presets-unsaved" />
        </div>
      )}
      {notice && <div className="w-full">{notice}</div>}
      <span className="font-mono text-label text-t4">
        {t({ id: 'edit-changes', args: { count: changes } })}
      </span>
      <TextButton tone="danger" onClick={onResetAll} disabled={changes === 0}>{t({ id: 'edit-reset-all' })}</TextButton>
      <span className="flex-1" />
      <div className="
        flex w-full flex-wrap items-center justify-end gap-3
        sm:w-auto
      "
      >
        {savePreset}
        <Button variant="primary" size="md" onClick={onDone}>
          {t({ id: 'edit-done' })}
        </Button>
      </div>
    </section>
  );
}
