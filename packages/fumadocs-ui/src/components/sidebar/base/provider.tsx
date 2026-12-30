import type { JSX } from "@solidjs/web";
import type { Setter, Accessor } from "solid-js";

import { createSignal, createEffect, createMemo } from "solid-js";

import { usePathname, useMediaQuery } from "@/framework";
import { useHotKey } from "@/utils/hotkey";

import type { SidebarTreeHandle, SidebarState } from "./context";

import { SidebarContext } from "./context";

interface SidebarProviderProps {
  /** Open folders through this depth, starting at 1. Defaults to 0. */
  defaultOpenLevel?: number;
  /** Prefetch links. The default depends on the framework. */
  prefetch?: boolean;
  /** Allow collapsing the desktop sidebar. Defaults to true. */
  collapsible?: boolean;
  children?: JSX.Element;
}

/** Collapses the desktop sidebar with Ctrl+B or Command+B. */
function useCollapseHotKey(
  setCollapsed: Setter<boolean>,
  enabled: Accessor<boolean>,
): void {
  useHotKey(
    (e) => {
      if (
        !(e.metaKey || e.ctrlKey) ||
        e.shiftKey ||
        e.altKey ||
        e.key !== "b"
      ) {
        return;
      }
      e.preventDefault();
      setCollapsed((prev) => !prev);
    },
    {
      get enabled() {
        return enabled();
      },
      ignoreTyping: true,
    },
  );
}

/**
 * Holds whether the sidebar is open or collapsed, and closes it on navigation.
 */
function SidebarProvider(props: SidebarProviderProps): JSX.Element {
  const closeOnRedirect = { current: true };
  const [open, setOpen] = createSignal(false);
  const [collapsed, setCollapsed] = createSignal(false);
  const [cursor, setCursor] = createSignal<string>();
  // Read only from key handlers, so a plain list is enough.
  const trees: SidebarTreeHandle[] = [];
  const pathname = usePathname();
  const mobile = useMediaQuery("(width < 768px)");

  createEffect(
    pathname,
    () => {
      if (closeOnRedirect.current) {
        setOpen(false);
      }
      closeOnRedirect.current = true;
      setCursor(undefined);
    },
    { defer: true },
  );

  const canCollapse = createMemo(
    () => props.collapsible !== false && !mobile(),
  );
  useCollapseHotKey(setCollapsed, canCollapse);

  const context: SidebarState = {
    get open() {
      return open();
    },
    setOpen,
    get collapsed() {
      return collapsed();
    },
    setCollapsed,
    closeOnRedirect,
    get defaultOpenLevel() {
      return props.defaultOpenLevel ?? 0;
    },
    get prefetch() {
      return props.prefetch;
    },
    get mode() {
      return mobile() ? "drawer" : "full";
    },
    get cursor() {
      return cursor();
    },
    setCursor,
    get tree() {
      return trees.at(-1);
    },
    registerTree(handle) {
      trees.push(handle);
      return () => {
        const index = trees.indexOf(handle);
        if (index !== -1) {
          trees.splice(index, 1);
        }
      };
    },
  };
  return <SidebarContext value={context}>{props.children}</SidebarContext>;
}

export type { SidebarProviderProps };
export { SidebarProvider };
