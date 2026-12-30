import type { Accessor } from "solid-js";

import scrollIntoView from "scroll-into-view-if-needed";
import { useContext, untrack, createEffect, createMemo } from "solid-js";

import { useSidebar, SidebarTreeContext } from "./context";

const treeRowClass =
  "outline-none [&:focus-visible>[data-slot=tree-label]]:ring-2 [&:focus-visible>[data-slot=tree-label]]:ring-fd-ring";

const cursorClass =
  "data-cursor:ring-2 data-cursor:ring-fd-primary data-cursor:ring-offset-1 data-cursor:ring-offset-fd-background";

/** The `data-cursor` value of a row: set while the tree's cursor is on it. */
function useCursor(
  value: Accessor<string | undefined>,
): Accessor<"" | undefined> {
  const sidebar = useSidebar();
  return () => {
    const v = value();
    return v !== undefined && sidebar.cursor === v ? "" : undefined;
  };
}

/** The value of an item or folder, when it is rendered inside the sidebar tree. */
function useTreeValue(value: Accessor<string | undefined>): string | undefined {
  const tree = useContext(SidebarTreeContext);
  return tree === false ? undefined : untrack(value);
}

/** The class that ui-sdk gives a rendered part, which its types leave open. */
function partClass(part: { class?: unknown }): string | undefined {
  return typeof part.class === "string" ? part.class : undefined;
}

/** Scrolls an item into view of the sidebar while it is active. */
function useAutoScroll(
  active: Accessor<boolean>,
  ref: Accessor<HTMLElement | null>,
): void {
  const sidebar = useSidebar();
  createEffect(
    createMemo(() => active() && sidebar.mode),
    (mode) => {
      if (mode === false) {
        return;
      }
      const element = ref();
      if (!element) {
        return;
      }
      scrollIntoView(element, {
        boundary: document.querySelector(
          mode === "drawer" ? "#nd-sidebar-mobile" : "#nd-sidebar",
        ),
        scrollMode: "if-needed",
      });
    },
  );
}

export {
  useTreeValue,
  useCursor,
  useAutoScroll,
  treeRowClass,
  partClass,
  cursorClass,
};
