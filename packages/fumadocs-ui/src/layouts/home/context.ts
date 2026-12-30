import { createContext, useContext } from "solid-js";

import type { BaseSlotsProps, LinkItemType } from "@/layouts/shared";

import type { HomeLayoutProps, HomeSlots } from ".";

interface HomeLayoutContext {
  props: BaseSlotsProps<HomeLayoutProps>;
  navItems: LinkItemType[];
  menuItems: LinkItemType[];
  slots: HomeSlots;
}

export const LayoutContext = createContext<HomeLayoutContext | false>(false);

/** Reads the props, slots and links of the layout around a component. */
export function useHomeLayout(): HomeLayoutContext {
  const context = useContext(LayoutContext);
  if (context === false) {
    throw new Error(
      "Please use this component under <HomeLayout /> (`fumadocs-ui/layouts/home`).",
    );
  }
  return context;
}
