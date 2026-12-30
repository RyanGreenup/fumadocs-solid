import type { JSX } from "@solidjs/web";

import { createContext, createSignal, flush, useContext } from "solid-js";

import { useHotKey } from "@/utils/hotkey";

interface SidebarProviderProps {
  /** @default true */
  collapsible?: boolean;
  children: JSX.Element;
}

interface SidebarState {
  collapsible: boolean;
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
}

const Context = createContext<SidebarState>();

/**
 * Holds whether the desktop sidebar is collapsed, and toggles it with Ctrl or
 * Command and B.
 */
function SidebarProvider(props: SidebarProviderProps): JSX.Element {
  const [collapsed, setCollapsed] = createSignal(false);
  const sidebar = {
    get collapsible() {
      return props.collapsible ?? true;
    },
    get collapsed() {
      return collapsed();
    },
    setCollapsed(value: boolean) {
      collapseWithFocus(() => {
        setCollapsed(value);
      });
    },
  };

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
      sidebar.setCollapsed(!sidebar.collapsed);
    },
    {
      get enabled() {
        return sidebar.collapsible;
      },
      ignoreTyping: true,
    },
  );

  return <Context value={sidebar}>{props.children}</Context>;
}

/** applies a collapse change, the focus moves to the visible sidebar trigger when the change hid the focused element */
function collapseWithFocus(update: () => void): void {
  const active = document.activeElement;
  update();
  flush();
  if (active && (!active.isConnected || active.matches("[inert] *"))) {
    document
      .querySelector<HTMLElement>('[aria-controls="nd-sidebar"]:not([inert] *)')
      ?.focus();
  }
}

/** Reads the state of the sidebar around a component. */
function useSidebar(): SidebarState {
  return useContext(Context);
}

export type { SidebarProviderProps };
export { useSidebar, SidebarProvider };
