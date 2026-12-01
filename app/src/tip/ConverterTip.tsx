import { useEffect } from 'react';
import { returnFocus } from '../ui/focusReturn';
import { TipToast } from './TipToast';
import { closeTipAsk, useTipAsked } from './tipNote';

/**
 * The converter's one tip ask, shown while a download has raised it. Closing it with focus
 * inside gives focus back to the element that raised it, or to the main card through
 * `onFocusMain` when that element is gone; leaving the view takes it off the screen.
 */
export function ConverterTip({ onFocusMain }: { onFocusMain: () => void }) {
  const asked = useTipAsked();
  useEffect(() => closeTipAsk, []);
  if (asked === null) return null;
  return (
    <TipToast
      onClose={(hadFocus) => {
        closeTipAsk();
        if (hadFocus) returnFocus(asked.opener, onFocusMain);
      }}
    />
  );
}
