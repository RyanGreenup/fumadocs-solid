import { createContext, useContext } from "solid-js";

import type { BaseSlotsProps, LayoutTab, LinkItemType } from "@/layouts/shared";

import type { DocsLayoutProps } from ".";
import type { DocsSlots } from "./client";

interface SlotsProps extends BaseSlotsProps<DocsLayoutProps> {
  tabs: LayoutTab[];
  tabMode: NonNullable<DocsLayoutProps["tabMode"]>;
  aiChat?: DocsLayoutProps["aiChat"];
}

export interface DocsLayoutContext {
  props: SlotsProps;
  isNavTransparent: boolean;
  navItems: LinkItemType[];
  menuItems: LinkItemType[];
  slots: DocsSlots;
}

export const LayoutContext = createContext<DocsLayoutContext | false>(false);

/** Whether a component is inside `<DocsLayout />`. */
export function useIsDocsLayout(): boolean {
  return useContext(LayoutContext) !== false;
}

/** Reads the props, slots and links of the layout around a component. */
export function useDocsLayout(): DocsLayoutContext {
  const context = useContext(LayoutContext);
  if (context === false) {
    throw new Error(
      "Please use <DocsPage /> (`fumadocs-ui/layouts/docs/page`) under <DocsLayout /> (`fumadocs-ui/layouts/docs`).",
    );
  }
  return context;
}
