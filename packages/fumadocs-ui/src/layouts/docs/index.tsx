import type { ComponentProps, JSX } from "@solidjs/web";
import type { Root as PageTreeRoot } from "fumadocs-core/page-tree";

import { createMemo, omit } from "solid-js";

import type {
  AIChatOptions,
  BaseLayoutProps,
  GetLayoutTabsOptions,
  LayoutTab,
} from "@/layouts/shared";

import { getLayoutTabs } from "@/layouts/shared";

import type { DocsSlots } from "./client";
import type { SidebarProps, SidebarProviderProps } from "./slots/sidebar";

import { LayoutBody } from "./client";

interface DocsLayoutProps extends BaseLayoutProps {
  tree: PageTreeRoot;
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

/**
 * A layout with a sidebar, a navbar and a table of contents around docs pages.
 */
function DocsLayout(props: DocsLayoutProps): JSX.Element {
  const tabs = createMemo(() => {
    const options = props.tabs ?? props.sidebar?.tabs;
    if (Array.isArray(options)) {
      return options;
    }
    return options === false ? [] : getLayoutTabs(props.tree, options);
  });

  const sidebarProps = createMemo(
    () => omit(props.sidebar ?? {}, "tabs", "tabMode"),
    { lazy: true },
  );
  return (
    <LayoutBody
      {...props}
      tabs={tabs()}
      tabMode={props.tabMode ?? props.sidebar?.tabMode}
      sidebar={props.sidebar && sidebarProps()}
    />
  );
}

export type { DocsLayoutProps };
export { DocsLayout };
export { type DocsSlots, useDocsLayout } from "./client";
