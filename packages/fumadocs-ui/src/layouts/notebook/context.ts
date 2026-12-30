import { createContext, useContext } from "solid-js";

import type { BaseSlotsProps, LayoutTab, LinkItemType } from "@/layouts/shared";

import type { DocsLayoutProps } from ".";
import type { DocsSlots } from "./client";
import type { SidebarProps } from "./slots/sidebar";

interface SlotsProps extends BaseSlotsProps<DocsLayoutProps> {
  sidebar: SidebarProps;
  tabMode: NonNullable<DocsLayoutProps["tabMode"]>;
  tabs: LayoutTab[];
  aiChat?: DocsLayoutProps["aiChat"];
}

export interface NotebookLayoutContext {
  props: SlotsProps;
  isNavTransparent: boolean;
  navItems: LinkItemType[];
  menuItems: LinkItemType[];
  slots: DocsSlots;
}

export const LayoutContext = createContext<NotebookLayoutContext>();

/** Reads the props, slots and links of the layout around a component. */
export function useNotebookLayout(): NotebookLayoutContext {
  return useContext(LayoutContext);
}
