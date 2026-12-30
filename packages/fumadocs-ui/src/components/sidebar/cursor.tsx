import type { JSX } from "@solidjs/web";
import type { TreeRow } from "@ui-sdk/solid/tree";

import { useShortcut } from "@ui-sdk/solid/shortcuts";
import { visibleTreeRows } from "@ui-sdk/solid/tree";
import { createSignal } from "solid-js";

import { useRouter } from "@/framework";

import { useSidebar } from "./base";

type Sidebar = ReturnType<typeof useSidebar>;

function visibleRows({ tree }: Sidebar): TreeRow[] {
  return tree ? visibleTreeRows(tree.items(), tree.expanded()) : [];
}

function isExpanded({ tree }: Sidebar, row: TreeRow): boolean {
  return tree?.expanded().includes(row.item.value) === true;
}

/** Expands or collapses the branch of a row. */
function toggleRow({ tree }: Sidebar, row: TreeRow, expand: boolean): void {
  const others = tree?.expanded().filter((v) => v !== row.item.value) ?? [];
  tree?.setExpanded(expand ? [...others, row.item.value] : others);
}

/** What a screen reader hears when the cursor reaches a row. */
function describeRow(row: TreeRow, expanded: boolean): string {
  const place = `${row.item.label}, level ${row.level}`;
  if (!row.item.children) {
    return place;
  }
  return `${place}, ${expanded ? "expanded" : "collapsed"}`;
}

interface Cursor {
  move: (delta: number) => void;
  /** Expands the row, enters it, or opens its page. */
  enter: (forceOpen: boolean) => void;
  /** Collapses the row, or goes to its parent. */
  leave: () => void;
}

function createCursor(
  sidebar: Sidebar,
  announce: (message: string) => void,
  openPage: (url: string) => void,
): Cursor {
  function set(row: TreeRow | undefined, expanded?: boolean): void {
    if (row) {
      sidebar.setCursor(row.item.value);
      announce(describeRow(row, expanded ?? isExpanded(sidebar, row)));
    }
  }

  /** The rows and the cursor's index. The first call only shows the cursor, at the current page. */
  function start(): { list: TreeRow[]; index: number } | undefined {
    if (sidebar.mode === "drawer") {
      // The drawer is modal and pauses page shortcuts; the tree's own arrow keys take over.
      sidebar.setOpen(true);
      requestAnimationFrame(() => {
        sidebar.tree?.controller.focus();
      });
      return undefined;
    }
    const list = visibleRows(sidebar);
    const value = sidebar.cursor ?? sidebar.tree?.current();
    const index = Math.max(
      0,
      list.findIndex((row) => row.item.value === value),
    );
    if (sidebar.cursor === undefined) {
      set(list.at(index));
      return undefined;
    }
    return list.length > 0 ? { list, index } : undefined;
  }

  return {
    move(delta) {
      const at = start();
      if (at) {
        const last = at.list.length - 1;
        set(at.list[Math.min(last, Math.max(0, at.index + delta))]);
      }
    },
    enter(forceOpen) {
      const at = start();
      if (!at) {
        return;
      }
      const row = at.list[at.index];
      const { children, href } = row.item;
      if (forceOpen || !children || children.length === 0) {
        if (href !== undefined && href !== "") {
          openPage(href);
        }
      } else if (isExpanded(sidebar, row)) {
        set(visibleRows(sidebar)[at.index + 1]);
      } else {
        toggleRow(sidebar, row, true);
        set(row, true);
      }
    },
    leave() {
      const at = start();
      if (!at) {
        return;
      }
      const row = at.list[at.index];
      if (row.item.children && isExpanded(sidebar, row)) {
        toggleRow(sidebar, row, false);
        set(row, false);
      } else if (row.parent !== null) {
        set(at.list.find((item) => item.item.value === row.parent));
      }
    },
  };
}

/** Adds a shortcut that repeats while its keys are held, also from an input. */
function useRepeatedShortcut(
  keys: string,
  run: () => void,
  description: string,
): void {
  useShortcut(keys, run, { allowInInput: true, repeat: true, description });
}

/**
 * Alt+h/j/k/l move a cursor through the sidebar tree without taking focus
 * from the page, so readers can browse the tree from the article.
 */
export function SidebarTreeCursor(): JSX.Element {
  const sidebar = useSidebar();
  const router = useRouter();
  const [message, setMessage] = createSignal("");
  const cursor = createCursor(
    sidebar,
    (text) => {
      setMessage(text);
    },
    (url) => {
      router.push(url);
    },
  );

  useRepeatedShortcut(
    "alt+j",
    () => {
      cursor.move(1);
    },
    "Sidebar: move the cursor down",
  );
  useRepeatedShortcut(
    "alt+k",
    () => {
      cursor.move(-1);
    },
    "Sidebar: move the cursor up",
  );
  useRepeatedShortcut(
    "alt+l",
    () => {
      cursor.enter(false);
    },
    "Sidebar: expand, or open the page",
  );
  useRepeatedShortcut(
    "alt+h",
    cursor.leave,
    "Sidebar: collapse, or go to the parent",
  );
  useShortcut(
    "alt+enter alt+shift+l",
    () => {
      cursor.enter(true);
    },
    {
      allowInInput: true,
      description: "Sidebar: open the page under the cursor",
    },
  );
  useShortcut(
    "escape",
    () => {
      sidebar.setCursor(undefined);
    },
    {
      allowInInput: true,
      when: () => sidebar.cursor !== undefined,
      description: "Sidebar: hide the cursor",
    },
  );

  return (
    <div class="sr-only" aria-live="polite">
      {message()}
    </div>
  );
}
