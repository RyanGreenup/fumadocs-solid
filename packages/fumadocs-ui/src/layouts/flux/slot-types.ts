import type { ComponentProps } from "@solidjs/web";
import type { Component } from "solid-js";

import type { BaseSlots } from "@/layouts/shared";

import type { SidebarProviderProps, SidebarProps } from "./slots/sidebar";
import type { TabDropdownProps } from "./slots/tab-dropdown";

interface DocsSlots extends BaseSlots {
  container: Component<ComponentProps<"div">>;
  tabDropdown: Component<TabDropdownProps>;
  sidebar: {
    provider: Component<SidebarProviderProps>;
    trigger: Component<ComponentProps<"button">>;
    root: Component<SidebarProps>;
    useSidebar: () => {
      collapsed: boolean;
      open: boolean;
      setOpen: (v: boolean) => void;
    };
  };
}

export type { DocsSlots };
