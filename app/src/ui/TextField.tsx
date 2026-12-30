import type { InputHTMLAttributes, KeyboardEvent, Ref } from 'react';

/** Text input; 16px below `sm` so phones do not zoom on focus. */
function field(mono: boolean): string {
  return `
    rounded-chip border border-field-border bg-field px-2 py-1.25 text-body
    text-t2 transition-colors outline-none
    placeholder:text-t5
    focus:border-accent/40
    aria-invalid:border-danger/60
    pointer-coarse:py-2.5
    ${mono ? 'font-mono sm:text-label' : 'sm:text-ui'}
  `;
}

/**
 * Whether a key press belongs to an input method, whose Enter accepts the word being composed. Safari
 * ends the composition before that Enter and marks it only by the key code 229.
 */
function composes(e: KeyboardEvent): boolean {
  return e.nativeEvent.isComposing || e.keyCode === 229;
}

/** A text input. `onKeyDown` gets only the keys that no input method takes. */
export function TextField({
  mono = false,
  className = '',
  onKeyDown,
  ...props
}: { mono?: boolean; ref?: Ref<HTMLInputElement> } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      onKeyDown={(e) => {
        if (!composes(e)) onKeyDown?.(e);
      }}
      className={`
        ${field(mono)}
        ${className}
      `}
    />
  );
}
