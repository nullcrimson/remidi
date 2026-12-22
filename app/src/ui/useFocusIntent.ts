import { useCallback, useLayoutEffect, useRef, useState } from 'react';

/** A callback ref that registers an element as a focus target. */
export type FocusRef = (el: HTMLElement | null) => void;

/**
 * Moves focus after the render an action causes, so the target may be an element that
 * render creates. The caller names its targets as `T`. `ref(target)` registers the element; `request(target)` focuses it once
 * the change is on screen, after any dialog that closed in the same render has handed
 * focus back to its opener.
 */
export function useFocusIntent<T extends string>() {
  const elements = useRef(new Map<T, HTMLElement>());
  const refs = useRef(new Map<T, FocusRef>());
  const [intent, setIntent] = useState<{ target: T } | null>(null);

  useLayoutEffect(() => {
    if (!intent) return;
    queueMicrotask(() => elements.current.get(intent.target)?.focus());
  }, [intent]);

  const ref = useCallback((target: T): FocusRef => {
    const known = refs.current.get(target);
    if (known) return known;
    const register: FocusRef = (el) => {
      if (el) elements.current.set(target, el);
      else if (elements.current.get(target)?.isConnected === false) elements.current.delete(target);
    };
    refs.current.set(target, register);
    return register;
  }, []);
  const request = useCallback((target: T) => setIntent({ target }), []);

  return { ref, request };
}
