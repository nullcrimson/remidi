import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ToastClose } from '../../src/core/toastClose';
import { Toast } from '../../src/ui/Toast';

function Shown({ onClose, answered }: { onClose: (hadFocus: boolean, how: ToastClose) => void; answered: (hadFocus: boolean) => void }) {
  return (
    <>
      <button type="button">Outside</button>
      <Toast tone="tip" role="group" label="Tip" lead={<p>Lead</p>} onClose={onClose}>
        {(focusInside) => <a href="#inside" onClick={() => answered(focusInside())}>Inside</a>}
      </Toast>
    </>
  );
}

function setup() {
  const onClose = vi.fn<(hadFocus: boolean, how: ToastClose) => void>();
  const answered = vi.fn<(hadFocus: boolean) => void>();
  render(<Shown onClose={onClose} answered={answered} />);
  return { onClose, answered };
}

describe('Toast', () => {
  it('draws its lead and its content inside one named card', () => {
    setup();
    const card = screen.getByRole('group', { name: 'Tip' });
    expect(card).toHaveTextContent('Lead');
    expect(card).toContainElement(screen.getByRole('link', { name: 'Inside' }));
  });

  it('closes on its close button, saying focus was inside', async () => {
    const { onClose } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledExactlyOnceWith(true, 'button');
  });

  it('closes on Escape while focus is inside', async () => {
    const { onClose } = setup();
    screen.getByRole('link', { name: 'Inside' }).focus();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledExactlyOnceWith(true, 'escape');
  });

  it('ignores Escape while focus is outside', async () => {
    const { onClose } = setup();
    screen.getByRole('button', { name: 'Outside' }).focus();
    await userEvent.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('tells an answer given inside it that focus was inside', async () => {
    const { answered } = setup();
    await userEvent.click(screen.getByRole('link', { name: 'Inside' }));
    expect(answered).toHaveBeenCalledExactlyOnceWith(true);
  });
});
