import type { ComponentProps, JSX } from "@solidjs/web";
import type { Root as PageTreeRoot } from "fumadocs-core/page-tree";
import type { Component } from "solid-js";

import { dynamic } from "@solidjs/web";

import type {
  BaseSlots,
  BaseLayoutProps,
  LayoutTab,
  GetLayoutTabsOptions,
  AIChatOptions,
} from "@/layouts/shared";

import { TreeContextProvider } from "@/contexts/tree";
import { SkipToContent, LayoutAIChat } from "@/layouts/shared/client";
import { cn } from "@/utils/cn";

import type { SidebarProviderProps, SidebarProps } from "./slots/sidebar";

import { LayoutContext } from "./context";
import { useLayoutState } from "./layout-state";

interface DocsSlots extends BaseSlots {
  header: Component<ComponentProps<"header">>;
  /**
   * The actions at the top right of page panel
   */
  actions: Component<ComponentProps<"div">>;
  sidebar: {
    provider: Component<SidebarProviderProps>;
    main: Component<SidebarProps>;
    drawer: Component;
  };
}

interface DocsLayoutProps extends BaseLayoutProps {
  tree: PageTreeRoot;
  tabs?: LayoutTab[] | GetLayoutTabsOptions | false;
  aiChat?: AIChatOptions;
  sidebar?: Omit<SidebarProviderProps, "children">;
  slots?: Partial<DocsSlots>;
}

/** A layout that shows pages on a raised panel beside the sidebar. */
function DocsLayout(props: DocsLayoutProps): JSX.Element {
  const layout = useLayoutState(props);
  const { slots } = layout;
  const Provider = dynamic(() => slots.sidebar.provider);
  const MainSidebar = dynamic(() => slots.sidebar.main);
  const Drawer = dynamic(() => slots.sidebar.drawer);
  const LayoutHeader = dynamic(() => slots.header);

  return (
    <LayoutContext value={layout}>
      <TreeContextProvider tree={props.tree}>
        <Provider {...props.sidebar}>
          <div
            id="fd-spacious-layout"
            // like docs layouts, the page is visible from `--fd-docs-row-3` to `--fd-docs-height`
            class="relative grid min-h-(--fd-layout-height) bg-fd-card transition-[grid-template-columns] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none [--fd-layout-height:calc(100dvh-var(--fd-banner-height,0px))] [--fd-header-height:--spacing(14)] [--fd-page-width:760px] [--fd-sidebar-width:0px] [--fd-sidebar-col:var(--fd-sidebar-width)] [--fd-toc-width:0px] max-md:[--fd-docs-row-3:calc(var(--fd-banner-height,0px)+var(--fd-header-height)+var(--fd-toc-popover-height,0px))] md:[--fd-docs-row-3:calc(var(--fd-banner-height,0px)+--spacing(2)+1px+var(--fd-header-height))] md:[--fd-docs-height:calc(100dvh---spacing(2)-1px)]"
            style={{
              "grid-template": `"sidebar header right" auto
"sidebar toc-popover right" var(--fd-toc-popover-height, 0px)
"sidebar main right" 1fr / var(--fd-sidebar-col) minmax(0, 1fr) auto`,
            }}
          >
            <SkipToContent />
            <MainSidebar />
            <LayoutHeader />
            <Drawer />
            {props.children}
            <LayoutAIChat
              chat={props.aiChat}
              class={cn(
                "[grid-area:right] xl:sticky xl:top-[calc(var(--fd-banner-height,0px)+--spacing(2))] xl:h-[calc(var(--fd-layout-height)---spacing(4))] xl:rounded-2xl xl:border xl:bg-fd-background xl:shadow-sm",
                props.aiChat?.open === true && "xl:me-2",
              )}
            />
          </div>
        </Provider>
      </TreeContextProvider>
    </LayoutContext>
  );
}

export type { DocsLayoutProps, DocsSlots };
export { DocsLayout };
export { useSpaciousLayout } from "./context";
