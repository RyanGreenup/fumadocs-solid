import type { JSX } from "@solidjs/web";
import type { Root as PageTreeRoot } from "fumadocs-core/page-tree";

import { dynamic } from "@solidjs/web";

import type {
  BaseLayoutProps,
  LayoutTab,
  GetLayoutTabsOptions,
  AIChatOptions,
} from "@/layouts/shared";

import { TreeContextProvider } from "@/contexts/tree";
import { SkipToContent, LayoutAIChat } from "@/layouts/shared/client";

import type { DocsSlots } from "./slot-types";
import type { SidebarProviderProps } from "./slots/sidebar";

import { LayoutContext } from "./context";
import { useLayoutState } from "./layout-state";

interface DocsLayoutProps extends BaseLayoutProps {
  tree: PageTreeRoot;
  tabs?: LayoutTab[] | GetLayoutTabsOptions | false;
  aiChat?: AIChatOptions;
  slots?: Partial<DocsSlots>;
  sidebar?: Omit<SidebarProviderProps, "children">;
}

/** A layout with a floating translucent sidebar and header. */
function DocsLayout(props: DocsLayoutProps): JSX.Element {
  const layout = useLayoutState(props);
  const { slots } = layout;
  const Provider = dynamic(() => slots.sidebar.provider);
  const MainSidebar = dynamic(() => slots.sidebar.main);
  const Drawer = dynamic(() => slots.sidebar.drawer);
  const LayoutHeader = dynamic(() => slots.header);
  const leftSpace = "calc(50% - var(--fd-main-width)/2 - var(--fd-left-width))";

  return (
    <LayoutContext value={layout}>
      <Provider {...props.sidebar}>
        <TreeContextProvider tree={props.tree}>
          <div
            id="fd-glass-layout"
            class="grid overflow-x-clip min-h-dvh [--fd-main-width:900px] [--fd-left-width:0px] [--fd-right-width:0px]"
            style={{
              "grid-template": `"left left-margin main right-margin right" 1fr / var(--fd-left-width) ${leftSpace} 1fr minmax(calc(50% - var(--fd-main-width)/2 - var(--fd-right-width) + min(${leftSpace}, 0px)), auto) var(--fd-right-width)`,
            }}
          >
            <SkipToContent />
            <Drawer />
            <MainSidebar />
            <LayoutHeader />
            {props.children}
            <LayoutAIChat
              chat={props.aiChat}
              class="[grid-area:right/right-margin/right/right] justify-self-end xl:sticky xl:top-[calc(var(--fd-header-height)+--spacing(2))] xl:h-[calc(100dvh-var(--fd-header-height)---spacing(4))] xl:me-2 xl:rounded-2xl xl:border xl:bg-fd-popover xl:shadow-sm"
            />
          </div>
        </TreeContextProvider>
      </Provider>
    </LayoutContext>
  );
}

export type { DocsLayoutProps, DocsLayoutProps as GlassLayoutProps };
export { DocsLayout, DocsLayout as GlassLayout };
export type { DocsSlots, DocsSlots as GlassSlots } from "./slot-types";
export { useGlassLayout } from "./context";
