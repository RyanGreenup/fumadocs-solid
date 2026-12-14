import type { ComponentProps, JSX } from "@solidjs/web";
import type * as PageTree from "fumadocs-core/page-tree";

import { createMemo, omit } from "solid-js";

import {
  getLayoutTabs,
  type AIChatOptions,
  type BaseLayoutProps,
  type GetLayoutTabsOptions,
  type LayoutTab,
} from "@/layouts/shared";

import type { SidebarProps, SidebarProviderProps } from "./slots/sidebar";

import { type DocsSlots, LayoutBody } from "./client";

export interface DocsLayoutProps extends BaseLayoutProps {
  tree: PageTree.Root;
  sidebar?: SidebarOptions;
  tabMode?: "top" | "auto";
  tabs?: LayoutTab[] | GetLayoutTabsOptions | false;
  containerProps?: ComponentProps<"div">;
  aiChat?: AIChatOptions;
  slots?: Partial<DocsSlots>;
  /** Page-level keyboard shortcuts and the `?` help dialog. Defaults to true. */
  keyboard?: boolean;
}

interface SidebarOptions extends SidebarProps, SidebarProviderProps {
  enabled?: boolean;
  /**
   * @deprecated use `slots.sidebar` instead.
   */
  component?: JSX.Element;
  /**
   * @deprecated use layout-level `tabMode` option instead.
   */
  tabMode?: "auto" | "top";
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
      tabMode={props.tabMode ?? props.sidebar?.tabMode}
      sidebar={props.sidebar && omit(props.sidebar, "tabs", "tabMode")}
    />
  );
}

export { type DocsSlots, useDocsLayout } from "./client";
