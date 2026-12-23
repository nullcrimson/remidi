import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SavedMappingChips } from '../../src/presets/SavedMappingChips';
import type { SavedMapping } from '../../src/presets/mappings';
import type { Engine } from '../../src/engine/midiremap';
import { engineId, presetName, typed } from '../typed';

const engines = typed<Engine[]>([
  { id: 'ggd_invasion', name: 'GGD Invasion', fullName: null },
  { id: 'ezdrummer', name: 'EZdrummer', fullName: null },
]);

const mapping = typed<SavedMapping>({
  id: 'p1',
  name: presetName('My kit'),
  src: 'ggd_invasion',
  tgt: 'ezdrummer',
  edits: { 'kick.main': 36 },
  srcEdits: {},
  updatedAt: 1,
});

function makeProps(overrides = {}) {
  return {
    mappings: [mapping],
    engines,
    atCap: false,
    onLoad: vi.fn(),
    onEdit: vi.fn(),
    onFocusFallback: vi.fn(),
    onRename: vi.fn(),
    onDuplicate: vi.fn(),
    onExport: vi.fn(),
    onRack: vi.fn(),
    onDelete: vi.fn(),
    ...overrides,
  };
}

describe('SavedMappingChips', () => {
  it('renders nothing when there are no mappings', () => {
    const { container } = render(<SavedMappingChips {...makeProps({ mappings: [] })} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders a chip per mapping', () => {
    const p = makeProps({
      mappings: [mapping, { ...mapping, id: 'p2', name: 'Second' }],
    });
    render(<SavedMappingChips {...p} />);
    expect(screen.getByRole('button', { name: /^My kit/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Second/ })).toBeInTheDocument();
  });

  it('applies a mapping on body click', async () => {
    const p = makeProps({
      mappings: [mapping, { ...mapping, id: 'p2', name: 'Second' }],
    });
    render(<SavedMappingChips {...p} />);
    await userEvent.click(screen.getByRole('button', { name: /^My kit/ }));
    expect(p.onLoad).toHaveBeenCalledWith(mapping);
  });

  it('disables the body of a stale mapping whose engine is gone', () => {
    render(<SavedMappingChips {...makeProps({ mappings: [{ ...mapping, tgt: engineId('removed_engine') }] })} />);
    expect(screen.getByRole('button', { name: /^My kit/ })).toBeDisabled();
  });
});
