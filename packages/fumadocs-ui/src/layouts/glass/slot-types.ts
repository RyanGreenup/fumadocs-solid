import type { DrawerController } from "@ui-sdk/solid/drawer";
import type { Component } from "solid-js";

import type { BaseSlots } from "@/layouts/shared";

import type { HeaderProps } from "./slots/header";
import type {
  SidebarProps,
  SidebarProviderProps,
  SidebarDrawerProps,
  useSidebar,
} from "./slots/sidebar";

interface DocsSlots extends BaseSlots {
  header: Component<HeaderProps>;
  sidebar: {
    main: Component<SidebarProps>;
    provider: Component<SidebarProviderProps>;
    use: typeof useSidebar;
    drawer: Component<SidebarDrawerProps>;
    drawerController: DrawerController<unknown, unknown>;
  };
}

export type { DocsSlots };
