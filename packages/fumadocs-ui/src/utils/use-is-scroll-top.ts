import type { Accessor } from "solid-js";

import { createEffect, createSignal } from "solid-js";

/**
 * Tracks whether the page is scrolled to the top, or `undefined` while
 * disabled.
 */
export function useIsScrollTop(options: {
  enabled?: boolean;
}): Accessor<boolean | undefined> {
  const [atTop, setAtTop] = createSignal<boolean>();
  const update = (): void => {
    setAtTop(window.scrollY < 10);
  };
  const watch = (): (() => void) => {
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      setAtTop();
    };
  };
  createEffect(
    () => options.enabled !== false,
    (enabled) => (enabled ? watch() : undefined),
  );
  return atTop;
}
