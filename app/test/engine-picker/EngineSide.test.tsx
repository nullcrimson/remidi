import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EngineSide } from '../../src/engine-picker/EngineSide';
import { storedName } from '../../src/browser/storage';
import type { Engine } from '../../src/engine/midiremap';
import { engineId, typed } from '../typed';

const engines = typed<Engine[]>([
  { id: 'addictive', name: 'Addictive Drums 2', fullName: null },
  { id: 'ggd_invasion', name: 'GGD Invasion', fullName: null },
  { id: 'ezdrummer', name: 'EZdrummer', fullName: null },
]);

function Side({ value, onChange, onTaken }: { value: string | null; onChange: (id: string) => void; onTaken: (engine: Engine) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <EngineSide
      side="to"
      label="TO"
      value={value === null ? null : engineId(value)}
      disabledId={engineId('ggd_invasion')}
      engines={engines}
      next={value === null}
      onChange={onChange}
      onTaken={onTaken}
      cardRef={() => {}}
      open={open}
      onOpenChange={setOpen}
    />
  );
}

function side(value: string | null, onChange = vi.fn(), onTaken = vi.fn()) {
  render(<Side value={value} onChange={onChange} onTaken={onTaken} />);
  return onChange;
}

const card = () => screen.getByRole('button', { name: /^TO/ });
const picker = () => screen.queryByRole('dialog', { name: 'Choose the TO engine' });

describe('EngineSide', () => {
  beforeEach(() => localStorage.clear());

  it('invites a choice on the card until an engine is chosen', () => {
    side(null);
    expect(card()).toHaveTextContent('Choose a drum plugin…');
    expect(card()).toHaveAttribute('aria-haspopup', 'dialog');
  });

  it('names the chosen engine on the card', () => {
    side('ezdrummer');
    expect(within(card()).getByTestId('chosen-engine')).toHaveTextContent('EZdrummer');
  });

  it('opens the picker with its filter focused', async () => {
    side(null);
    await userEvent.click(card());
    expect(picker()).toBeInTheDocument();
    expect(within(picker()!).getByRole('combobox', { name: 'Filter TO engines' })).toHaveFocus();
  });

  it('closes the picker on a pick and gives focus back to the card', async () => {
    const onChange = side(null);
    await userEvent.click(card());
    await userEvent.click(within(picker()!).getByRole('option', { name: 'EZdrummer' }));
    expect(onChange).toHaveBeenCalledWith('ezdrummer');
    expect(picker()).not.toBeInTheDocument();
    expect(card()).toHaveFocus();
  });

  it.each([
    ['a click', () => userEvent.click(within(picker()!).getByRole('option', { name: 'EZdrummer' }))],
    ['Enter', () => userEvent.keyboard('{Enter}')],
  ])('closes the picker on %s on the engine already chosen, and changes nothing', async (_, choose) => {
    const onChange = side('ezdrummer');
    await userEvent.click(card());
    await choose();
    expect(picker()).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('closes the picker on Escape without picking', async () => {
    const onChange = side(null);
    await userEvent.click(card());
    await userEvent.keyboard('{Escape}');
    expect(picker()).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('offers every favourite as a one-press pick', () => {
    localStorage.setItem(storedName('favorites:to'), JSON.stringify(['addictive', 'ezdrummer', 'extra_one', 'extra_two']));
    render(
      <EngineSide
        side="to"
        label="TO"
        value={null}
        disabledId={null}
        engines={[
          ...engines,
          ...typed<Engine[]>([
            { id: 'extra_one', name: 'Extra One', fullName: null },
            { id: 'extra_two', name: 'Extra Two', fullName: null },
          ]),
        ]}
        next
        onChange={() => {}}
        onTaken={() => {}}
        cardRef={() => {}}
        open={false}
        onOpenChange={() => {}}
      />,
    );
    expect(within(screen.getByRole('list', { name: 'Favourites' })).getAllByRole('button')).toHaveLength(4);
  });

  const favourite = (name: string) =>
    within(screen.getByRole('list', { name: 'Favourites' })).getByRole('button', { name });

  it('picks an idle favourite in one press', async () => {
    localStorage.setItem(storedName('favorites:to'), JSON.stringify(['ezdrummer', 'addictive', 'ggd_invasion']));
    const onChange = side('ezdrummer');
    await userEvent.click(favourite('Addictive Drums 2'));
    expect(onChange).toHaveBeenCalledWith('addictive');
  });

  it('keeps the chosen favourite in the list, marked as pressed', () => {
    localStorage.setItem(storedName('favorites:to'), JSON.stringify(['ezdrummer', 'addictive']));
    side('ezdrummer');
    expect(favourite('EZdrummer')).toHaveAttribute('aria-pressed', 'true');
    expect(favourite('Addictive Drums 2')).toHaveAttribute('aria-pressed', 'false');
  });

  it('does not pick the chosen favourite again', async () => {
    localStorage.setItem(storedName('favorites:to'), JSON.stringify(['ezdrummer']));
    const onChange = side('ezdrummer');
    await userEvent.click(favourite('EZdrummer'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('dims the other side’s engine among the favourites and does not pick it', async () => {
    localStorage.setItem(storedName('favorites:to'), JSON.stringify(['ggd_invasion']));
    const onChange = side(null);
    expect(favourite('GGD Invasion')).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(favourite('GGD Invasion'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('says why when the other side’s engine is pressed among the favourites', async () => {
    localStorage.setItem(storedName('favorites:to'), JSON.stringify(['ggd_invasion', 'ezdrummer']));
    const onTaken = vi.fn();
    side(null, vi.fn(), onTaken);
    await userEvent.click(favourite('EZdrummer'));
    expect(onTaken).not.toHaveBeenCalled();
    await userEvent.click(favourite('GGD Invasion'));
    expect(onTaken).toHaveBeenCalledExactlyOnceWith(engines[1]);
  });
});
