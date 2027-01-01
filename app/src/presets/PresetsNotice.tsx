import { useT } from '../locale/localeContext';

/** Says what is wrong with the stored presets: not kept by the browser, or kept but not read. */
export function PresetsNotice({ id }: { id: 'presets-unsaved' | 'presets-unreadable' }) {
  const t = useT();
  return (
    <p
      role="status"
      className="rounded-chip bg-danger/10 p-3 text-ui text-danger"
    >
      {t({ id })}
    </p>
  );
}
