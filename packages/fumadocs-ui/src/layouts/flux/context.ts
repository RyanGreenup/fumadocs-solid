import { createContext, useContext } from "solid-js";

import type { BaseSlotsProps, LayoutTab, LinkItemType } from "@/layouts/shared";

import type { DocsSlots } from ".";

export interface FluxLayoutContext {
  props: BaseSlotsProps & { tabs: LayoutTab[] };
  menuItems: LinkItemType[];
  navItems: LinkItemType[];
  slots: DocsSlots;
}

export const LayoutContext = createContext<FluxLayoutContext>();

/** Reads the props, slots and links of the layout around a component. */
export function useFluxLayout(): FluxLayoutContext {
  return useContext(LayoutContext);
}
