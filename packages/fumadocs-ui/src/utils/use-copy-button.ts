import type { Accessor } from "solid-js";

import { createSignal, onSettled } from "solid-js";

/** Tracks a copy button: `checked` stays true for a moment after copying. */
export function useCopyButton(
  onCopy: () => void | Promise<void>,
): [checked: Accessor<boolean>, onClick: () => Promise<void>] {
  const [checked, setChecked] = createSignal(false);
  let timeout!: ReturnType<typeof setTimeout> | undefined;
  let attempt = 0;
  onSettled(() => () => {
    attempt += 1;
    globalThis.clearTimeout(timeout);
  });
  return [
    checked,
    async () => {
      attempt += 1;
      const current = attempt;
      await onCopy();
      if (current !== attempt) {
        return;
      }
      globalThis.clearTimeout(timeout);
      setChecked(true);
      timeout = globalThis.setTimeout(() => {
        setChecked(false);
      }, 1500);
    },
  ];
}
