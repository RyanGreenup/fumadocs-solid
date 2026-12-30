import type { ComponentProps, JSX } from "@solidjs/web";
import type { Root as PageTreeRoot } from "fumadocs-core/page-tree";

import { createMemo, omit } from "solid-js";

import type {
  AIChatOptions,
  GetLayoutTabsOptions,
  LayoutTab,
  NavOptions,
  BaseLayoutProps,
} from "@/layouts/shared";

import { getLayoutTabs } from "@/layouts/shared";

import type { DocsSlots } from "./client";
import type { SidebarProps, SidebarProviderProps } from "./slots/sidebar";

import { LayoutBody } from "./client";

interface DocsLayoutProps extends Omit<BaseLayoutProps, "nav"> {
  tree: PageTreeRoot;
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

/**
 * A layout with a full-width navbar above the sidebar, docs pages and table of
 * contents.
 */
function DocsLayout(props: DocsLayoutProps): JSX.Element {
  const tabs = createMemo(() => {
    const options = props.tabs ?? props.sidebar?.tabs;
    if (Array.isArray(options)) {
      return options;
    }
    return options === false ? [] : getLayoutTabs(props.tree, options);
  });
  const sidebarProps = createMemo(() => omit(props.sidebar ?? {}, "tabs"), {
    lazy: true,
  });
  return <LayoutBody {...props} tabs={tabs()} sidebar={sidebarProps()} />;
}

export type { DocsLayoutProps };
export { DocsLayout };
export { useNotebookLayout, type DocsSlots } from "./client";
