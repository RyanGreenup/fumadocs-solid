import { createSignal, onSettled, type Accessor } from "solid-js";

export function useCopyButton(
  onCopy: () => void | Promise<void>,
): [checked: Accessor<boolean>, onClick: () => Promise<void>] {
  const [checked, setChecked] = createSignal(false);
  let timeout: number | undefined;
  let attempt = 0;
  onSettled(() => () => {
    attempt++;
    window.clearTimeout(timeout);
  });
  return [
    checked,
    async () => {
      const current = ++attempt;
      await onCopy();
      if (current !== attempt) return;
      window.clearTimeout(timeout);
      setChecked(true);
      timeout = window.setTimeout(() => setChecked(false), 1500);
    },
  ];
}
