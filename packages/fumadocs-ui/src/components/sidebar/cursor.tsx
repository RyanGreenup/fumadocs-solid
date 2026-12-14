import { useShortcut } from "@ui-sdk/solid/shortcuts";
import { type TreeRow, visibleTreeRows } from "@ui-sdk/solid/tree";
import { createSignal } from "solid-js";

import { useRouter } from "@/framework";

import { useSidebar } from "./base";

/**
 * Alt+h/j/k/l move a cursor through the sidebar tree without taking focus
 * from the page, so readers can browse the tree from the article.
 */
export function SidebarTreeCursor() {
  const sidebar = useSidebar();
  const router = useRouter();
  const [message, setMessage] = createSignal("");

  function rows(): TreeRow[] {
    const tree = sidebar.tree;
    return tree ? visibleTreeRows(tree.items(), tree.expanded()) : [];
  }

  function isExpanded(row: TreeRow) {
    return !!sidebar.tree?.expanded().includes(row.item.value);
  }

  function set(row: TreeRow | undefined, expanded = row && isExpanded(row)) {
    if (!row) return;
    sidebar.setCursor(row.item.value);
    const branch = row.item.children
      ? expanded
        ? ", expanded"
        : ", collapsed"
      : "";
    setMessage(`${row.item.label}, level ${row.level}${branch}`);
  }

  /** The cursor's row, starting at the current page. Returns null in drawer mode. */
  function start(): { list: TreeRow[]; index: number } | null {
    if (sidebar.mode === "drawer") {
      // The drawer is modal and pauses page shortcuts; the tree's own arrow keys take over.
      sidebar.setOpen(true);
      requestAnimationFrame(() => sidebar.tree?.controller.focus());
      return null;
    }
    const list = rows();
    if (list.length === 0) return null;
    if (sidebar.cursor === null) {
      const current = sidebar.tree?.current();
      const index = Math.max(
        0,
        list.findIndex((row) => row.item.value === current),
      );
      set(list[index]);
      return null;
    }
    const index = list.findIndex((row) => row.item.value === sidebar.cursor);
    return { list, index: Math.max(0, index) };
  }

  function move(delta: number) {
    const at = start();
    if (!at) return;
    const next = Math.min(at.list.length - 1, Math.max(0, at.index + delta));
    set(at.list[next]);
  }

  function open(row: TreeRow) {
    if (row.item.href) router.push(row.item.href);
  }

  function right(forceOpen: boolean) {
    const at = start();
    if (!at) return;
    const row = at.list[at.index];
    if (forceOpen || !row.item.children?.length) {
      open(row);
      return;
    }
    if (isExpanded(row)) {
      set(rows()[at.index + 1]);
    } else {
      sidebar.tree!.setExpanded([...sidebar.tree!.expanded(), row.item.value]);
      set(row, true);
    }
  }

  function left() {
    const at = start();
    if (!at) return;
    const row = at.list[at.index];
    if (row.item.children && isExpanded(row)) {
      sidebar.tree!.setExpanded(
        sidebar.tree!.expanded().filter((v) => v !== row.item.value),
      );
      set(row, false);
      return;
    }
    if (row.parent !== null)
      set(at.list.find((item) => item.item.value === row.parent));
  }

  const options = { allowInInput: true as const, repeat: true };
  useShortcut("alt+j", () => move(1), {
    ...options,
    description: "Sidebar: move the cursor down",
  });
  useShortcut("alt+k", () => move(-1), {
    ...options,
    description: "Sidebar: move the cursor up",
  });
  useShortcut("alt+l", () => right(false), {
    ...options,
    description: "Sidebar: expand, or open the page",
  });
  useShortcut("alt+h", left, {
    ...options,
    description: "Sidebar: collapse, or go to the parent",
  });
  useShortcut("alt+enter alt+shift+l", () => right(true), {
    allowInInput: true,
    description: "Sidebar: open the page under the cursor",
  });
  useShortcut("escape", () => sidebar.setCursor(null), {
    allowInInput: true,
    when: () => sidebar.cursor !== null,
    description: "Sidebar: hide the cursor",
  });

  return (
    <div class="sr-only" aria-live="polite">
      {message()}
    </div>
  );
}
