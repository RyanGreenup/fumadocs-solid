import { createEffect, createSignal } from "solid-js";

export function useIsScrollTop(options: { enabled?: boolean }) {
  const [atTop, setAtTop] = createSignal<boolean>();
  createEffect(
    () => options.enabled !== false,
    (enabled) => {
      if (!enabled) {
        setAtTop(undefined);
        return;
      }
      const update = () => setAtTop(window.scrollY < 10);
      update();
      window.addEventListener("scroll", update, { passive: true });
      return () => window.removeEventListener("scroll", update);
    },
  );
  return atTop;
}
