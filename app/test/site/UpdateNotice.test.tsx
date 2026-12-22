import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { builtEntry } from '../../src/browser/build';
import type { Outdated } from '../../src/browser/update';
import { UpdateNotice } from '../../src/site/UpdateNotice';

const NEWER: Outdated = { latest: builtEntry('/assets/index-newer.js'), failed: false, age: 'hour' };

const READY = 'A new version of Drumverter is out.';
const NEEDED = 'This tab runs an older version of Drumverter, and a part it needs is gone. Reload to continue.';
const LOSS = 'Reloading clears the files you added.';
const KEEPS = 'Saved presets and settings stay.';
const PRESETS = 'Presets from this visit go too.';

function draw(over: Partial<Parameters<typeof UpdateNotice>[0]> = {}) {
  const onReload = vi.fn();
  const onClose = vi.fn();
  const props = { outdated: NEWER, files: false, presetsUnsaved: false, settingsKept: true, onReload, onClose, ...over };
  const view = render(<UpdateNotice {...props} />);
  return { onReload, onClose, rerender: (next: Partial<typeof props>) => view.rerender(<UpdateNotice {...props} {...next} />) };
}

const notice = () => screen.getByRole('status', { name: 'New version' });

describe('UpdateNotice', () => {
  it('says a new version is out, and nothing about a loss when nothing would be lost', () => {
    draw();
    expect(notice()).toHaveTextContent(READY);
    expect(notice()).not.toHaveTextContent(LOSS);
    expect(notice()).not.toHaveTextContent(KEEPS);
  });

  it('says the added files go and saved presets and settings stay', () => {
    draw({ files: true });
    expect(notice()).toHaveTextContent(`${LOSS} ${KEEPS}`);
  });

  it('leaves out that settings stay when the storage keeps nothing', () => {
    draw({ files: true, settingsKept: false });
    expect(notice()).toHaveTextContent(LOSS);
    expect(notice()).not.toHaveTextContent(KEEPS);
  });

  it('says presets from this visit go when the storage refused them', () => {
    draw({ presetsUnsaved: true });
    expect(notice()).toHaveTextContent(PRESETS);
    expect(notice()).not.toHaveTextContent(LOSS);
  });

  it('names both losses, and no keeping, with files added and presets not stored', () => {
    draw({ files: true, presetsUnsaved: true });
    expect(notice()).toHaveTextContent(`${LOSS} ${PRESETS}`);
    expect(notice()).not.toHaveTextContent(KEEPS);
  });

  it('says a needed part is gone after a failed load', () => {
    draw({ outdated: { ...NEWER, failed: true }, files: true });
    expect(notice()).toHaveTextContent(NEEDED);
    expect(notice()).not.toHaveTextContent(READY);
    expect(notice()).toHaveTextContent(LOSS);
  });

  it('follows the files and presets while it is shown', () => {
    const { rerender } = draw();
    rerender({ files: true });
    expect(notice()).toHaveTextContent(LOSS);
    rerender({ files: false, presetsUnsaved: true });
    expect(notice()).not.toHaveTextContent(LOSS);
    expect(notice()).toHaveTextContent(PRESETS);
  });

  it('reloads on Reload', async () => {
    const { onReload, onClose } = draw();
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(onReload).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
  });
});
