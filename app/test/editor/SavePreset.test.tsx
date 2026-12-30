import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SavePreset } from '../../src/editor/SavePreset';
import type { SavedMapping } from '../../src/presets/mappings';
import { enginePair, presetName, typed } from '../typed';

const props = { pair: enginePair('ggd_invasion', 'ezdrummer'), existingPreset: undefined, atCap: false, onSave: vi.fn(), onUpdate: vi.fn() };

describe('SavePreset', () => {
  it('saves a new preset under the pair name it suggests', async () => {
    const onSave = vi.fn();
    render(<SavePreset {...props} onSave={onSave} />);
    await userEvent.click(screen.getByRole('button', { name: 'Save as preset' }));
    expect(screen.getByLabelText('Preset name')).toHaveValue('GGD→EZD');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).toHaveBeenCalledWith('GGD→EZD');
  });

  it('updates the preset the edits came from', async () => {
    const onUpdate = vi.fn();
    const mine = typed<SavedMapping>({ id: 'p1', name: presetName('mine'), src: 'ggd_invasion', tgt: 'ezdrummer', edits: {}, srcEdits: {}, updatedAt: 1 });
    render(<SavePreset {...props} existingPreset={mine} onUpdate={onUpdate} />);
    await userEvent.click(screen.getByRole('button', { name: 'Update preset' }));
    expect(screen.getByLabelText('Preset name')).toHaveValue('mine');
    await userEvent.click(screen.getByRole('button', { name: 'Update' }));
    expect(onUpdate).toHaveBeenCalledWith(mine, 'mine');
  });
});
