import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SourceEditor } from '../../src/editor/SourceEditor';
import type { Assigning } from '../../src/editor/assigning';
import type { Drum, CanonEntry, Note } from '../../src/engine/midiremap';
import type { SrcEdits } from '../../src/setup/overrides';
import { family_order } from '../stubs/wasm';
import { typed } from '../typed';

const notes = typed<Drum[]>([{ note: 24, canon: 'kick.main', label: 'Kick', family: 'Kick' as const }]);

const options = typed<CanonEntry[]>([
  { canon: 'kick.main', label: 'Kick', family: 'Kick' as const },
  { canon: 'china.1.hit', label: 'China 1', family: 'Cymbals' as const },
]);

function setup(srcEdits: SrcEdits = {}, assigning: Assigning | null = null) {
  const onSet = vi.fn();
  const onClear = vi.fn();
  render(
    <SourceEditor
      notes={notes}
      srcEdits={srcEdits}
      options={options}
      families={family_order()}
      base="c1"
      assigning={assigning}
      onSet={onSet}
      onClear={onClear}
    />,
  );
  return { onSet, onClear };
}

describe('SourceEditor', () => {
  it('assigns a canon to a source note via the picker', async () => {
    const { onSet } = setup();
    await userEvent.click(screen.getByRole('button', { name: /C1/ }));
    const dialog = screen.getByRole('dialog', { name: /Canon for/i });
    await userEvent.click(within(dialog).getByText('China 1'));
    expect(onSet).toHaveBeenCalledWith(24, 'china.1.hit');
  });

  it('clears an existing source override', async () => {
    const { onClear } = setup(typed<SrcEdits>({ 24: 'china.1.hit' }));
    await userEvent.click(screen.getByRole('button', { name: /Clear source note/i }));
    expect(onClear).toHaveBeenCalledWith(24);
  });

  it('leaves focus on the row of the note it cleared', async () => {
    setup(typed<SrcEdits>({ 24: 'china.1.hit' }));
    await userEvent.click(screen.getByRole('button', { name: /Clear source note/i }));
    expect(screen.getByRole('button', { name: /^C1/ })).toHaveFocus();
  });

  it('shows an unassigned default note as unassigned', () => {
    setup(typed<SrcEdits>({ 24: null }));
    const row = screen.getByRole('button', { name: /^C1/ });
    expect(row).toHaveTextContent('— unassigned');
    expect(row).not.toHaveTextContent('Kick');
  });

  it('gives an unassigned default note a way back', async () => {
    const { onClear } = setup(typed<SrcEdits>({ 24: null }));
    await userEvent.click(screen.getByRole('button', { name: /Clear source note/i }));
    expect(onClear).toHaveBeenCalledWith(24);
  });

  it('adds an arbitrary note and opens its picker', async () => {
    setup();
    await userEvent.type(screen.getByLabelText('Add source note'), '96{Enter}');
    expect(screen.getByRole('dialog', { name: /Canon for/i })).toBeInTheDocument();
  });

  it('rejects a note outside 0–127 visibly', async () => {
    setup();
    const input = screen.getByRole('textbox', { name: 'Add source note' });
    await userEvent.type(input, '200{Enter}');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Enter a note number from 0 to 127');
    expect(screen.queryByRole('dialog', { name: /Canon for/i })).not.toBeInTheDocument();
  });

  it('drops the rejection when the input is cleared', async () => {
    setup();
    const input = screen.getByRole('textbox', { name: 'Add source note' });
    await userEvent.type(input, '200{Enter}');
    await userEvent.clear(input);
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByText('Enter a note number from 0 to 127')).not.toBeInTheDocument();
  });

  it('accepts a valid note after a rejected one', async () => {
    setup();
    const input = screen.getByRole('textbox', { name: 'Add source note' });
    await userEvent.type(input, '200{Enter}');
    await userEvent.clear(input);
    await userEvent.type(input, '60{Enter}');
    expect(screen.getByRole('dialog', { name: /Canon for/i })).toBeInTheDocument();
  });

  it('opened on one note, lists it and opens its picker', () => {
    setup({}, { kind: 'note', note: typed<Note>(49) });
    expect(screen.getByRole('button', { name: /^C#3/ })).toHaveTextContent('unmapped');
    expect(screen.getByRole('dialog', { name: 'Canon for C#3' })).toBeInTheDocument();
  });

  it('opened on a list of notes, lists each with no picker and focuses the lowest', () => {
    setup({}, { kind: 'notes', notes: typed<Note[]>([49, 1]) });
    expect(screen.getByRole('button', { name: /^C#3/ })).toHaveTextContent('unmapped');
    expect(screen.getByRole('button', { name: /^C#-1/ })).toHaveTextContent('unmapped');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^C#-1/ })).toHaveFocus();
  });

  it('rejects text that is not a whole number', async () => {
    setup();
    const input = screen.getByRole('textbox', { name: 'Add source note' });
    await userEvent.type(input, '4.5');
    await userEvent.click(screen.getByRole('button', { name: 'add' }));
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });
});
