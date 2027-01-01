import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CardDropzone } from '../../../src/convert/files/CardDropzone';

const mid = () => new File([new Uint8Array([1, 2])], 'a.mid', { type: 'audio/midi' });
const txt = () => new File([new Uint8Array([9])], 'note.txt', { type: 'text/plain' });

/** Whether the page stopped the browser from acting on an event of `type`, which would open a dropped file. */
function stopped(type: string): boolean {
  const event = new Event(type, { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

describe('CardDropzone', () => {
  it('keeps the browser from opening a file dropped anywhere, for as long as it is mounted', () => {
    const { unmount } = render(<CardDropzone onFiles={() => {}}><div>body</div></CardDropzone>);
    expect([stopped('dragover'), stopped('drop')]).toEqual([true, true]);
    unmount();
    expect([stopped('dragover'), stopped('drop')]).toEqual([false, false]);
  });

  it('shows the overlay while dragging', () => {
    render(
      <CardDropzone onFiles={() => {}}>
        <div>body</div>
      </CardDropzone>,
    );
    expect(screen.queryByText(/drop \.mid/i)).toBeNull();
    fireEvent.dragEnter(window);
    expect(screen.getByText(/drop \.mid/i)).toBeInTheDocument();
    expect(screen.getByText('or an exported preset (.json)')).toBeInTheDocument();
  });

  it('hides the overlay on a balanced leave', () => {
    render(
      <CardDropzone onFiles={() => {}}>
        <div>body</div>
      </CardDropzone>,
    );
    fireEvent.dragEnter(window);
    fireEvent.dragLeave(window);
    expect(screen.queryByText(/drop \.mid/i)).toBeNull();
  });

  it('loads dropped .mid files and ignores non-mid', async () => {
    const onFiles = vi.fn();
    render(
      <CardDropzone onFiles={onFiles}>
        <div>body</div>
      </CardDropzone>,
    );
    fireEvent.drop(window, { dataTransfer: { files: [mid(), txt()] } });
    await waitFor(() => expect(onFiles).toHaveBeenCalledTimes(1));
    const arg = onFiles.mock.calls[0][0];
    expect(arg.map((f: { name: string }) => f.name)).toEqual(['a.mid']);
    expect(Array.from(arg[0].bytes)).toEqual([1, 2]);
  });

  it('names a dropped non-MIDI file as skipped', async () => {
    const onFiles = vi.fn();
    render(
      <CardDropzone onFiles={onFiles}>
        <div>body</div>
      </CardDropzone>,
    );
    fireEvent.drop(window, { dataTransfer: { files: [txt()] } });
    await waitFor(() => expect(onFiles).toHaveBeenCalledWith([], ['note.txt'], [], { mid: [], presets: [] }));
  });

  it('hands over an empty drop, such as a clip dragged from a DAW', () => {
    const onFiles = vi.fn();
    render(
      <CardDropzone onFiles={onFiles}>
        <div>body</div>
      </CardDropzone>,
    );
    fireEvent.drop(window, { dataTransfer: { files: [] } });
    expect(onFiles.mock.calls).toEqual([[[], []]]);
  });

  it('hides the overlay after a drop', () => {
    render(
      <CardDropzone onFiles={() => {}}>
        <div>body</div>
      </CardDropzone>,
    );
    fireEvent.dragEnter(window);
    fireEvent.drop(window, { dataTransfer: { files: [mid()] } });
    expect(screen.queryByText(/drop \.mid/i)).toBeNull();
  });
});
