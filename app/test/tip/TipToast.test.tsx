import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TipToast } from '../../src/tip/TipToast';

describe('TipToast', () => {
  it('offers three amounts and any other, each on its own Stripe page in a new tab', () => {
    render(<TipToast onClose={() => {}} />);
    expect(screen.getAllByRole('link').map((l) => [l.textContent, l.getAttribute('href'), l.getAttribute('target'), l.getAttribute('rel')])).toEqual([
      ['€3', 'https://buy.stripe.com/aFacN5bdV6xx5Pg8ZG6wE00', '_blank', 'noopener'],
      ['€5', 'https://buy.stripe.com/dRm8wPdm39JJb9A2Bi6wE01', '_blank', 'noopener'],
      ['€10', 'https://buy.stripe.com/5kQeVddm3aNN91sa3K6wE02', '_blank', 'noopener'],
      ['Other amount', 'https://buy.stripe.com/eVq7sL81J4pp91s1xe6wE03', '_blank', 'noopener'],
    ]);
  });

  it('closes on Escape while focus is inside', async () => {
    const onClose = vi.fn();
    render(<TipToast onClose={onClose} />);
    screen.getByRole('link', { name: '€3' }).focus();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledExactlyOnceWith(true);
  });
});
