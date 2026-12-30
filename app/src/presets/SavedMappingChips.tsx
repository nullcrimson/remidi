import { useT } from '../locale/localeContext';
import { useRef, type ComponentProps } from 'react';
import { flushSync } from 'react-dom';
import type { Engine } from '../engine/midiremap';
import type { SavedMapping } from './mappings';
import { MonoLabel } from '../ui/MonoLabel';
import { SavedMappingChip } from './SavedMappingChip';

export function SavedMappingChips({
  mappings,
  engines,
  onFocusFallback,
  onDelete,
  ...chip
}: {
  mappings: SavedMapping[];
  engines: Engine[];
  /** Where focus goes when the last chip is deleted. */
  onFocusFallback: () => void;
} & Omit<ComponentProps<typeof SavedMappingChip>, 'mapping' | 'known'>) {
  const t = useT();
  const listRef = useRef<HTMLUListElement>(null);
  const remove = (preset: SavedMapping) => {
    const at = mappings.findIndex((m) => m.id === preset.id);
    flushSync(() => onDelete(preset));
    const chips = listRef.current?.querySelectorAll<HTMLElement>('[data-chip-main]') ?? [];
    const next = chips[Math.min(at, chips.length - 1)];
    if (next) next.focus();
    else onFocusFallback();
  };
  if (mappings.length === 0) return null;
  const known = (id: string) => engines.some((e) => e.id === id);

  return (
    <div
      role="group"
      aria-label={t({ id: 'saved-group' })}
      className="flex flex-col gap-2"
    >
      <MonoLabel>{t({ id: 'saved-heading' })}</MonoLabel>
      <ul ref={listRef} className="flex flex-wrap gap-2">
        {mappings.map((m) => (
          <SavedMappingChip
            key={m.id}
            mapping={m}
            known={known(m.src) && known(m.tgt)}
            {...chip}
            onDelete={remove}
          />
        ))}
      </ul>
    </div>
  );
}
