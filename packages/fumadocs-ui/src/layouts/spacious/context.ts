import { createContext, useContext } from "solid-js";

import type { BaseSlotsProps, LayoutTab, LinkItemType } from "@/layouts/shared";

import type { DocsLayoutProps, DocsSlots } from ".";

interface SlotsProps extends BaseSlotsProps<DocsLayoutProps> {
  tabs: LayoutTab[];
  aiChat?: DocsLayoutProps["aiChat"];
}

export interface SpaciousLayoutContext {
  props: SlotsProps;
  navItems: LinkItemType[];
  menuItems: LinkItemType[];
  slots: DocsSlots;
}

export const LayoutContext = createContext<SpaciousLayoutContext>();

/** Reads the props, slots and links of the layout around a component. */
export function useSpaciousLayout(): SpaciousLayoutContext {
  return useContext(LayoutContext);
}
