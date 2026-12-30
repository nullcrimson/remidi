import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../../src/ui/Button';
import { ChipRadioGroup } from '../../src/ui/ChipRadioGroup';
import { ChipSelect } from '../../src/ui/ChipSelect';
import { IconButton } from '../../src/ui/IconButton';
import { ProseLink } from '../../src/ui/ProseLink';
import { TextButton } from '../../src/ui/TextButton';
import { TextField } from '../../src/ui/TextField';
import { TAG_TONES } from '../../src/ui/styles';
import css from '../../src/index.css?raw';

const SIZES = [
  { value: 's', label: 'Small' },
  { value: 'l', label: 'Large' },
] as const;

describe('tag', () => {
  const start = css.indexOf('@utility tag {');
  const block = css.slice(start, css.indexOf('\n}\n', start));

  it.each(TAG_TONES)('every tag tone has a rule: %s', (tone) => {
    expect(block).toContain(`&[data-tone='${tone}'] {`);
  });
});

describe('ChipRadioGroup', () => {
  it('renders radios with the current one checked', () => {
    render(<ChipRadioGroup labelledBy="x" options={SIZES} value="s" onChange={() => {}} />);
    expect(screen.getByRole('radio', { name: 'Small' })).toBeChecked();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('reports clicks', async () => {
    const onChange = vi.fn();
    render(<ChipRadioGroup labelledBy="x" options={SIZES} value="s" onChange={onChange} />);
    await userEvent.click(screen.getByText('Large'));
    expect(onChange).toHaveBeenLastCalledWith('l');
  });

  it('reports arrow keys', async () => {
    const onChange = vi.fn();
    render(<ChipRadioGroup labelledBy="x" options={SIZES} value="s" onChange={onChange} />);
    screen.getByRole('radio', { name: 'Small' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith('l');
  });
});

describe('ChipSelect', () => {
  const renderSelect = (onChange = vi.fn()) => {
    render(
      <>
        <span id="lbl">Size</span>
        <ChipSelect labelledBy="lbl" options={SIZES} value="s" onChange={onChange} />
      </>,
    );
    return screen.getByRole('combobox', { name: 'Size' });
  };

  it('hides its caret from assistive technology', () => {
    renderSelect();
    expect(screen.getByText('▾')).toHaveAttribute('aria-hidden', 'true');
  });

  it('reports the chosen option', async () => {
    const onChange = vi.fn();
    const select = renderSelect(onChange);
    await userEvent.selectOptions(select, 'l');
    expect(onChange).toHaveBeenCalledWith('l');
  });
});

describe('Button', () => {
  it('shows and links the reason while disabled', () => {
    render(
      <Button variant="primary" size="lg" disabled reason="Add a file" onClick={() => {}}>
        Go
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Go' });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription('Add a file');
  });

  it('shows no reason while enabled', () => {
    render(
      <Button variant="primary" size="lg" reason="Add a file" onClick={() => {}}>
        Go
      </Button>,
    );
    expect(screen.queryByText('Add a file')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Go' })).not.toHaveAttribute('aria-describedby');
  });

  it('fires onClick', async () => {
    const onClick = vi.fn();
    render(<Button variant="primary" size="md" onClick={onClick}>P</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'P' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('TextButton', () => {
  it('fires onClick', async () => {
    const onClick = vi.fn();
    render(<TextButton onClick={onClick}>View report →</TextButton>);
    await userEvent.click(screen.getByRole('button', { name: 'View report →' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('is a link when given href', () => {
    render(<TextButton href="blob:x" download="a.mid">Download</TextButton>);
    expect(screen.getByRole('link', { name: 'Download' })).toHaveAttribute('download', 'a.mid');
  });
});

describe('IconButton', () => {
  it('is named by its label', async () => {
    const onClick = vi.fn();
    render(<IconButton label="Close" onClick={onClick}>×</IconButton>);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('ProseLink', () => {
  it('opens outside the app safely', () => {
    render(<ProseLink href="https://example.com">site</ProseLink>);
    const link = screen.getByRole('link', { name: 'site' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});

describe('TextField', () => {
  it('passes on the Enter that is typed and not the one that accepts a composed word', () => {
    const onKeyDown = vi.fn();
    render(<TextField aria-label="Name" onKeyDown={onKeyDown} />);
    const field = screen.getByLabelText('Name');
    fireEvent.keyDown(field, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(field, { key: 'Enter', keyCode: 229 });
    expect(onKeyDown).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: 'Enter', keyCode: 13 });
    expect(onKeyDown).toHaveBeenCalledOnce();
  });

  it('passes input props through', async () => {
    const onChange = vi.fn();
    render(<TextField aria-label="Name" mono value="" onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Name' });
    await userEvent.type(input, 'a');
    expect(onChange).toHaveBeenCalled();
  });
});
