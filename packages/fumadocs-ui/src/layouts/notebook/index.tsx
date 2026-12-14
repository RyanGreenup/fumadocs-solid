import type { ComponentProps } from "@solidjs/web";
import type * as PageTree from "fumadocs-core/page-tree";

import { createMemo, omit } from "solid-js";

import {
  type AIChatOptions,
  type GetLayoutTabsOptions,
  type LayoutTab,
  type NavOptions,
  type BaseLayoutProps,
  getLayoutTabs,
} from "@/layouts/shared";

import type { SidebarProps, SidebarProviderProps } from "./slots/sidebar";

import { type DocsSlots, LayoutBody } from "./client";

export interface DocsLayoutProps extends Omit<BaseLayoutProps, "nav"> {
  tree: PageTree.Root;
  tabs?: LayoutTab[] | GetLayoutTabsOptions | false;
  tabMode?: "sidebar" | "navbar";
  sidebar?: SidebarOptions;
  nav?: NavOptions & { mode?: "top" | "auto" };
  containerProps?: ComponentProps<"div">;
  aiChat?: AIChatOptions;
  slots?: Partial<DocsSlots>;
}

interface SidebarOptions extends SidebarProps, SidebarProviderProps {
  /**
   * @deprecated use layout-level `tabs` option instead.
   */
  tabs?: LayoutTab[] | GetLayoutTabsOptions | false;
}

export function DocsLayout(props: DocsLayoutProps) {
  const tabs = createMemo(() => {
    const options = props.tabs ?? props.sidebar?.tabs;
    if (Array.isArray(options)) return options;
    return options === false ? [] : getLayoutTabs(props.tree, options);
  });
  return (
    <LayoutBody
      {...props}
      tabs={tabs()}
      sidebar={omit(props.sidebar ?? {}, "tabs")}
    />
  );
}

export { useNotebookLayout, type DocsSlots } from "./client";
