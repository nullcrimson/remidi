import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LibraryList } from '../../src/engine-picker/LibraryList';
import { loadTranslator } from '../../src/locale/i18n';
import { LocaleContext } from '../../src/locale/localeContext';
import type { Engine } from '../../src/engine/midiremap';
import { engineId, typed } from '../typed';

const engines = typed<Engine[]>([
  { id: 'addictive', name: 'Addictive Drums 2', fullName: null },
  { id: 'ggd_invasion', name: 'GGD Invasion', fullName: null },
  { id: 'ezdrummer', name: 'EZdrummer', fullName: null },
]);
const DEFAULTS = { favorites: new Set<string>(), onToggleFavorite: () => {}, filterRef: () => {}, disabledId: null };

const combobox = () => screen.getByRole('combobox', { name: 'Filter FROM engines' });
const active = () => {
  const id = combobox().getAttribute('aria-activedescendant');
  return id ? document.getElementById(id)?.getAttribute('aria-label') : null;
};

describe('LibraryList', () => {
  it('is one combobox over a listbox of options', () => {
    render(<LibraryList {...DEFAULTS} side="from" label="FROM" value={engineId('ggd_invasion')} engines={engines} onChange={() => {}} />);
    const box = combobox();
    const list = screen.getByRole('listbox', { name: 'FROM engines' });
    expect(box).toHaveAttribute('aria-controls', list.id);
    expect(box).toHaveAttribute('aria-expanded', 'true');
    expect(box).toHaveAttribute('aria-autocomplete', 'list');
    expect(within(list).getAllByRole('option')).toHaveLength(3);
    expect(screen.getByRole('option', { name: 'GGD Invasion' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('option', { name: 'EZdrummer' })).toHaveAttribute('aria-selected', 'false');
    expect(screen.queryByRole('button', { name: /GGD Invasion|Favorite/ })).not.toBeInTheDocument();
    expect(box).toHaveAccessibleDescription(/Enter picks/);
  });

  it('starts on the chosen engine', async () => {
    render(<LibraryList {...DEFAULTS} side="from" label="FROM" value={engineId('ggd_invasion')} engines={engines} onChange={() => {}} />);
    await userEvent.click(combobox());
    expect(active()).toBe('GGD Invasion');
  });

  it('moves down with the arrow key', async () => {
    render(<LibraryList {...DEFAULTS} side="from" label="FROM" value={engineId('ggd_invasion')} engines={engines} onChange={() => {}} />);
    await userEvent.click(combobox());
    await userEvent.keyboard('{ArrowDown}');
    expect(active()).toBe('EZdrummer');
  });

  it('stops at the last engine', async () => {
    render(<LibraryList {...DEFAULTS} side="from" label="FROM" value={engineId('ggd_invasion')} engines={engines} onChange={() => {}} />);
    await userEvent.click(combobox());
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(active()).toBe('EZdrummer');
  });

  it('moves up with the arrow key', async () => {
    render(<LibraryList {...DEFAULTS} side="from" label="FROM" value={engineId('ggd_invasion')} engines={engines} onChange={() => {}} />);
    await userEvent.click(combobox());
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    expect(active()).toBe('Addictive Drums 2');
  });

  it('picks the active engine with Enter', async () => {
    const onChange = vi.fn();
    render(<LibraryList {...DEFAULTS} side="from" label="FROM" value={engineId('ggd_invasion')} engines={engines} onChange={onChange} />);
    await userEvent.click(combobox());
    await userEvent.keyboard('{ArrowUp}');
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith('addictive');
  });

  describe('with the engine chosen on the other side', () => {
    const renderDisabled = () => {
      const onChange = vi.fn();
      render(
        <LibraryList
          {...DEFAULTS}
          side="from"
          label="FROM"
          value={engineId('addictive')}
          disabledId={engineId('ggd_invasion')}
          engines={engines}
          onChange={onChange}
        />,
      );
      return onChange;
    };

    it('marks it disabled', () => {
      renderDisabled();
      const disabled = screen.getByRole('option', { name: 'GGD Invasion' });
      expect(disabled).toHaveAttribute('aria-disabled', 'true');
    });

    it('skips it with the arrow keys', async () => {
      renderDisabled();
      await userEvent.click(combobox());
      await userEvent.keyboard('{ArrowDown}');
      expect(active()).toBe('EZdrummer');
    });

    it('does not pick it with a click', async () => {
      const onChange = renderDisabled();
      await userEvent.click(screen.getByRole('option', { name: 'GGD Invasion' }));
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  it('makes the first match active while typing', async () => {
    render(<LibraryList {...DEFAULTS} side="from" label="FROM" value={engineId('ggd_invasion')} engines={engines} onChange={() => {}} />);
    await userEvent.type(combobox(), 'ez');
    expect(screen.queryByRole('option', { name: 'GGD Invasion' })).toBeNull();
    expect(active()).toBe('EZdrummer');
  });

  it('picks the first match with Enter', async () => {
    const onChange = vi.fn();
    render(<LibraryList {...DEFAULTS} side="from" label="FROM" value={engineId('ggd_invasion')} engines={engines} onChange={onChange} />);
    await userEvent.type(combobox(), 'ez');
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith('ezdrummer');
  });

  it('filters case-insensitively', async () => {
    render(<LibraryList {...DEFAULTS} side="from" label="FROM" value={engineId('ggd_invasion')} engines={engines} onChange={() => {}} />);
    await userEvent.type(combobox(), 'INV');
    expect(screen.getAllByRole('option').map((o) => o.getAttribute('aria-label'))).toEqual(['GGD Invasion']);
  });

  it('says when nothing matches', async () => {
    render(<LibraryList {...DEFAULTS} side="from" label="FROM" value={engineId('ggd_invasion')} engines={engines} onChange={() => {}} />);
    await userEvent.type(combobox(), 'INVzzz');
    expect(screen.getByText('no matches')).toBeInTheDocument();
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(combobox()).not.toHaveAttribute('aria-activedescendant');
  });

  it('clears the filter on Escape while keeping focus', async () => {
    render(<LibraryList {...DEFAULTS} side="from" label="FROM" value={engineId('ggd_invasion')} engines={engines} onChange={() => {}} />);
    await userEvent.type(combobox(), 'inv');
    await userEvent.keyboard('{Escape}');
    expect(combobox()).toHaveValue('');
    expect(combobox()).toHaveFocus();
    expect(screen.getAllByRole('option')).toHaveLength(3);
  });

  it('clears the filter with the clear button', async () => {
    render(<LibraryList {...DEFAULTS} side="from" label="FROM" value={engineId('ggd_invasion')} engines={engines} onChange={() => {}} />);
    await userEvent.type(combobox(), 'inv');
    await userEvent.click(screen.getByRole('button', { name: 'Clear filter' }));
    expect(screen.getAllByRole('option')).toHaveLength(3);
  });

  it('picks an engine with a click', async () => {
    const onChange = vi.fn();
    render(<LibraryList {...DEFAULTS} side="from" label="FROM" value={engineId('ggd_invasion')} engines={engines} onChange={onChange} />);
    await userEvent.click(screen.getByRole('option', { name: 'EZdrummer' }));
    expect(onChange).toHaveBeenCalledWith('ezdrummer');
  });

  it('matches the full engine name while showing the short one', async () => {
    const named = [...engines, ...typed<Engine[]>([{ id: 'sd3', name: 'Superior Drummer 3', fullName: 'Toontrack Superior Drummer 3' }])];
    render(<LibraryList {...DEFAULTS} side="from" label="FROM" value={null} engines={named} onChange={() => {}} />);
    await userEvent.type(combobox(), 'toontrack');
    expect(screen.getAllByRole('option').map((o) => o.getAttribute('aria-label'))).toEqual(['Superior Drummer 3']);
  });

  it('shows the full engine name on hover when it differs', async () => {
    const named = typed<Engine[]>([{ id: 'sd3', name: 'Superior Drummer 3', fullName: 'Toontrack Superior Drummer 3' }]);
    render(<LibraryList {...DEFAULTS} side="from" label="FROM" value={null} engines={named} onChange={() => {}} />);
    await userEvent.hover(screen.getByText('Superior Drummer 3'));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Toontrack Superior Drummer 3');
  });

  it('does not change selection when filtering hides it', async () => {
    const onChange = vi.fn();
    render(<LibraryList {...DEFAULTS} side="from" label="FROM" value={engineId('ezdrummer')} engines={engines} onChange={onChange} />);
    await userEvent.type(combobox(), 'invasion');
    expect(onChange).not.toHaveBeenCalled();
  });

  const renderFavourites = () => {
    const onChange = vi.fn();
    const onToggleFavorite = vi.fn();
    render(
      <LibraryList
        {...DEFAULTS}
        side="from"
        label="FROM"
        value={engineId('ggd_invasion')}
        engines={engines}
        onChange={onChange}
        favorites={new Set()}
        onToggleFavorite={onToggleFavorite}
      />,
    );
    return { onChange, onToggleFavorite };
  };

  it('toggles a favourite with Ctrl+Enter', async () => {
    const { onToggleFavorite } = renderFavourites();
    await userEvent.click(combobox());
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    expect(onToggleFavorite).toHaveBeenLastCalledWith('ggd_invasion');
  });

  it('toggles a favourite with the star', async () => {
    const { onToggleFavorite } = renderFavourites();
    await userEvent.click(screen.getByTestId('star-ezdrummer'));
    expect(onToggleFavorite).toHaveBeenLastCalledWith('ezdrummer');
  });

  it('does not select an engine when toggling a favourite', async () => {
    const { onChange } = renderFavourites();
    await userEvent.click(combobox());
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    await userEvent.click(screen.getByTestId('star-ezdrummer'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('hides the star from assistive technology', () => {
    renderFavourites();
    expect(screen.getByTestId('star-ezdrummer')).toHaveAttribute('aria-hidden', 'true');
  });

  it('pins starred engines in a Favourites group above the rest', () => {
    render(
      <LibraryList
        {...DEFAULTS}
        side="from"
        label="FROM"
        value={engineId('ggd_invasion')}
        engines={engines}
        onChange={() => {}}
        favorites={new Set(['ezdrummer'])}
        onToggleFavorite={() => {}}
      />,
    );
    const favourites = screen.getByRole('group', { name: 'Favourites' });
    expect(within(favourites).getAllByRole('option').map((o) => o.getAttribute('aria-label'))).toEqual(['EZdrummer']);
    const rest = screen.getByRole('group', { name: 'All engines' });
    expect(within(rest).getAllByRole('option')).toHaveLength(2);
  });

  it('uses no groups when none are starred', () => {
    render(
      <LibraryList {...DEFAULTS} side="from" label="FROM" value={engineId('ggd_invasion')} engines={engines} onChange={() => {}} />,
    );
    expect(screen.queryByRole('group', { name: 'Favourites' })).toBeNull();
  });

  it('uses no groups when all are starred', () => {
    render(
      <LibraryList
        {...DEFAULTS}
        side="from"
        label="FROM"
        value={engineId('ggd_invasion')}
        engines={engines}
        onChange={() => {}}
        favorites={new Set(['ggd_invasion', 'ezdrummer', 'addictive'])}
        onToggleFavorite={() => {}}
      />,
    );
    expect(screen.queryByRole('group', { name: 'Favourites' })).toBeNull();
  });

  it('scrolls the list to the selected engine when it is out of view', () => {
    const props = ['getBoundingClientRect', 'clientHeight'] as const;
    const saved = props.map((p) => Object.getOwnPropertyDescriptor(HTMLElement.prototype, p));
    Object.defineProperty(HTMLElement.prototype, 'getBoundingClientRect', {
      configurable: true,
      value(this: HTMLElement) {
        return new DOMRect(0, this.getAttribute('aria-selected') === 'true' ? 600 : 0, 200, 30);
      },
    });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 240 });
    try {
      const { rerender } = render(
        <LibraryList {...DEFAULTS} side="from" label="FROM" value={null} engines={engines} onChange={() => {}} />,
      );
      const list = screen.getByRole('listbox');
      expect(list.scrollTop).toBe(0);
      rerender(<LibraryList {...DEFAULTS} side="from" label="FROM" value={engineId('ezdrummer')} engines={engines} onChange={() => {}} />);
      expect(list.scrollTop).toBe(495);
    } finally {
      props.forEach((p, i) => {
        const d = saved[i];
        if (d) Object.defineProperty(HTMLElement.prototype, p, d);
        else Reflect.deleteProperty(HTMLElement.prototype, p);
      });
    }
  });
});

describe('LibraryList in another language', () => {
  it('shows the filter placeholder in that language', async () => {
    const pl = await loadTranslator('pl');
    render(
      <LocaleContext.Provider value={{ translator: pl, switchTo: () => undefined, failed: null }}>
        <LibraryList {...DEFAULTS} side="from" label="ŹRÓDŁO" value={engineId('ggd_invasion')} engines={engines} onChange={() => {}} />
      </LocaleContext.Provider>,
    );
    expect(screen.getByRole('combobox')).toHaveAttribute('placeholder', pl.t({ id: 'library-filter-placeholder' }));
    expect(screen.getByRole('combobox')).not.toHaveAttribute('placeholder', 'filter…');
  });
});
