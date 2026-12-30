import { createEffect } from "solid-js";

/**
 * Listen to `keydown` on window, skipping keys that are already handled or composing text.
 */
function useHotKey(
  onKeyDown: (e: KeyboardEvent) => void,
  options: {
    enabled?: boolean;
    /** ignore it while typing in an editable element (e.g. `<input />`), or when a dialog is opened */
    ignoreTyping?: boolean;
  } = {},
): void {
  const listener = (e: KeyboardEvent): void => {
    if (e.defaultPrevented || e.isComposing || e.key === "Process") {
      return;
    }
    if (options.ignoreTyping === true && isTypingTarget(e.target)) {
      return;
    }
    onKeyDown(e);
  };

  const listen = (): (() => void) => {
    globalThis.addEventListener("keydown", listener);
    return () => {
      globalThis.removeEventListener("keydown", listener);
    };
  };

  createEffect(
    () => options.enabled ?? true,
    (enabled) => (enabled ? listen() : undefined),
  );
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (target.isContentEditable) {
    return true;
  }
  if (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) {
    return true;
  }

  return target.closest('[role="dialog"]') !== null;
}

export { useHotKey };
