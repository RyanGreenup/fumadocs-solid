import { onCleanup } from "solid-js";

/**
 * Delay a callback until calls stop for a time.
 *
 * Call it in a component or another reactive owner: a pending call is
 * dropped when the owner is disposed.
 * @param report - Receives the value of the last call.
 * @param delayMs - Reads the delay in ms at each call.
 * @returns The debounced function.
 */
function createDebounced<T>(
  report: (value: T) => void,
  delayMs: () => number,
): (value: T) => void {
  const pending: { timer?: ReturnType<typeof setTimeout> } = {};
  onCleanup(() => {
    clearTimeout(pending.timer);
  });
  return (value) => {
    clearTimeout(pending.timer);
    pending.timer = setTimeout(() => {
      report(value);
    }, delayMs());
  };
}

export { createDebounced };
