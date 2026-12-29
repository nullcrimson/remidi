import { useT } from '../locale/localeContext';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { PresetName } from '../engine/midiremap';
import type { SavedMapping } from './mappings';
import { ChipMenu, type ChipMenuItem } from './ChipMenu';
import { ChipRename } from './ChipRename';
import { engineCode } from '../engine/engineCode';
import { editCount } from '../setup/overrides';
import { track } from '../stats/stats';

const CHIP_BOX = 'flex items-stretch overflow-hidden rounded-panel border border-hairline bg-field';

const ICON_BTN = `
  flex w-6 shrink-0 items-center justify-center border-l border-hairline
  pointer-coarse:w-11
  text-label text-t5 transition-colors
`;

export function SavedMappingChip({
  mapping,
  known,
  atCap,
  onLoad,
  onEdit,
  onRename,
  onDuplicate,
  onExport,
  onRack,
  onDelete,
}: {
  mapping: SavedMapping;
  known: boolean;
  atCap: boolean;
  onLoad: (m: SavedMapping) => void;
  onEdit: (m: SavedMapping) => void;
  onRename: (opened: SavedMapping, name: PresetName) => void;
  onDuplicate: (m: SavedMapping) => void;
  onExport: (m: SavedMapping) => void;
  onRack: (m: SavedMapping) => void;
  onDelete: (m: SavedMapping) => void;
}) {
  const t = useT();
  /** The version whose name is being changed, or null. */
  const [renaming, setRenaming] = useState<SavedMapping | null>(null);
  const mainRef = useRef<HTMLButtonElement>(null);

  const endRename = (name: PresetName | null) => {
    flushSync(() => {
      if (renaming && name) onRename(renaming, name);
      setRenaming(null);
    });
    mainRef.current?.focus();
  };

  const managed = (action: 'rename' | 'duplicate' | 'export' | 'delete', run: ChipMenuItem['run']): ChipMenuItem['run'] => (focusButton) => {
    track('preset-managed', { action });
    run(focusButton);
  };

  const items: ChipMenuItem[] = [
    { label: t({ id: 'chip-rename' }), title: undefined, run: managed('rename', () => setRenaming(mapping)), disabled: false, danger: false },
    {
      label: t({ id: 'chip-duplicate' }),
      title: atCap ? t({ id: 'chip-at-cap' }) : undefined,
      run: managed('duplicate', (focusButton) => {
        onDuplicate(mapping);
        focusButton();
      }),
      disabled: atCap,
      danger: false,
    },
    { label: t({ id: 'chip-export' }), title: undefined, run: managed('export', () => onExport(mapping)), disabled: false, danger: false },
    {
      label: t({ id: 'chip-rack' }),
      title: known ? undefined : t({ id: 'chip-unavailable' }),
      run: (focusButton) => {
        onRack(mapping);
        focusButton();
      },
      disabled: !known,
      danger: false,
    },
    { label: t({ id: 'chip-delete' }), title: undefined, run: managed('delete', () => onDelete(mapping)), disabled: false, danger: true },
  ];

  if (renaming) {
    return (
      <li className={CHIP_BOX}>
        <ChipRename name={mapping.name} onDone={endRename} />
      </li>
    );
  }

  return (
    <li className={CHIP_BOX}>
      <button
        ref={mainRef}
        data-chip-main
        type="button"
        disabled={!known}
        onClick={() => onLoad(mapping)}
        title={known ? t({ id: 'chip-overrides', args: { count: editCount(mapping) } }) : t({ id: 'chip-unavailable' })}
        className="
          flex min-w-0 items-center gap-2 py-1.5 pr-2 pl-2.5 text-left text-ui
          enabled:hover:bg-white/3
          disabled:opacity-40
          pointer-coarse:py-3
        "
      >
        <span className="max-w-40 truncate text-t2">{mapping.name}</span>
        <span className="shrink-0 font-mono text-label text-t5">
          {`${engineCode(mapping.src)}→${engineCode(mapping.tgt)}`}
        </span>
      </button>
      <button
        type="button"
        aria-label={t({ id: 'chip-edit', args: { name: mapping.name } })}
        disabled={!known}
        onClick={() => onEdit(mapping)}
        className={`
          ${ICON_BTN}
          enabled:hover:bg-white/5 enabled:hover:text-accent
          disabled:opacity-40
        `}
      >
        ✎
      </button>
      {/* The key closes an open menu when the preset changes under it, so Delete never takes a version nobody saw. */}
      <ChipMenu
        key={`${mapping.updatedAt} ${mapping.name}`}
        label={t({ id: 'chip-more', args: { name: mapping.name } })}
        items={items}
        buttonClass={`
          ${ICON_BTN}
          hover:bg-white/5 hover:text-t2
        `}
      />
    </li>
  );
}
