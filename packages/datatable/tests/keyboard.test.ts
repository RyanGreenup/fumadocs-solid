import { describe, expect, it, vi } from "vitest";

import {
  DATATABLE_ACTIONS,
  DEFAULT_DATATABLE_KEYMAP,
  keyDescriptor,
} from "../src";

vi.setConfig({ testTimeout: 5000 });

// A real KeyboardEvent, so the descriptor comes from what the DOM emits
const keyEvent = (
  key: string,
  modifiers: KeyboardEventInit = {},
): KeyboardEvent => new KeyboardEvent("keydown", { key, ...modifiers });

describe("keyboard", () => {
  it("gives the bare key when no modifier is held", () => {
    expect(keyDescriptor(keyEvent("ArrowDown"))).toBe("ArrowDown");
  });

  it("puts one modifier before the key", () => {
    expect(keyDescriptor(keyEvent("Tab", { shiftKey: true }))).toBe(
      "Shift+Tab",
    );
  });

  it("orders the modifiers alphabetically", () => {
    const all = keyEvent("A", {
      altKey: true,
      ctrlKey: true,
      metaKey: true,
      shiftKey: true,
    });
    const some = keyEvent("A", { ctrlKey: true, shiftKey: true });

    expect(keyDescriptor(all)).toBe("Alt+Ctrl+Meta+Shift+A");
    expect(keyDescriptor(some)).toBe("Ctrl+Shift+A");
  });

  it("binds every action in the default keymap", () => {
    const bound = new Set(Object.values(DEFAULT_DATATABLE_KEYMAP));
    const unbound = DATATABLE_ACTIONS.filter((action) => !bound.has(action));

    expect(unbound).toStrictEqual([]);
  });

  it("maps the usual keys in the default keymap", () => {
    expect(DEFAULT_DATATABLE_KEYMAP["ArrowDown"]).toBe("moveDown");
    expect(DEFAULT_DATATABLE_KEYMAP["ArrowUp"]).toBe("moveUp");
    expect(DEFAULT_DATATABLE_KEYMAP["Enter"]).toBe("select");
    expect(DEFAULT_DATATABLE_KEYMAP[" "]).toBe("select");
    expect(DEFAULT_DATATABLE_KEYMAP["Escape"]).toBe("clear");
  });
});
