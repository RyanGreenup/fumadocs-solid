import type * as PageTree from "fumadocs-core/page-tree";

import { dynamic, type ComponentProps } from "@solidjs/web";
import {
  type Component,
  createContext,
  createMemo,
  merge,
  useContext,
} from "solid-js";

import { TreeContextProvider } from "@/contexts/tree";
import {
  type AIChatOptions,
  type BaseLayoutProps,
  type BaseSlots,
  type BaseSlotsProps,
  baseSlots,
  getLayoutTabs,
  type GetLayoutTabsOptions,
  type LayoutTab,
  type LinkItemType,
  useLinkItems,
} from "@/layouts/shared";
import { AIChatPanel, SkipToContent } from "@/layouts/shared/client";
import { cn } from "@/utils/cn";

import { HeaderActions } from "./slots/actions";
import { Header } from "./slots/header";
import {
  Sidebar,
  SidebarDrawer,
  SidebarProvider,
  type SidebarProps,
  type SidebarProviderProps,
} from "./slots/sidebar";

export interface DocsSlots extends BaseSlots {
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

export interface DocsLayoutProps extends BaseLayoutProps {
  tree: PageTree.Root;
  tabs?: LayoutTab[] | GetLayoutTabsOptions | false;
  aiChat?: AIChatOptions;
  sidebar?: Omit<SidebarProviderProps, "children">;
  slots?: Partial<DocsSlots>;
}

interface SlotsProps extends BaseSlotsProps<DocsLayoutProps> {
  tabs: LayoutTab[];
  aiChat?: DocsLayoutProps["aiChat"];
}

const LayoutContext = createContext<{
  props: SlotsProps;
  navItems: LinkItemType[];
  menuItems: LinkItemType[];
  slots: DocsSlots;
}>();

export function useSpaciousLayout() {
  return useContext(LayoutContext);
}

const { useBaseSlots } = baseSlots({
  useProps() {
    return useSpaciousLayout().props;
  },
});

const defaultSidebar = {
  provider: SidebarProvider,
  main: Sidebar,
  drawer: SidebarDrawer,
};

export function DocsLayout(props: DocsLayoutProps) {
  const linkItems = useLinkItems(props);
  const { baseSlots, baseProps } = useBaseSlots(props);
  const tabs = createMemo(() => {
    const options = props.tabs;
    if (Array.isArray(options)) return options;
    if (options === false) return [];
    return getLayoutTabs(props.tree, {
      transform: (option) => option,
      ...options,
    });
  });
  const slots: DocsSlots = merge(baseSlots, {
    get header() {
      return props.slots?.header ?? Header;
    },
    get actions() {
      return props.slots?.actions ?? HeaderActions;
    },
    get sidebar() {
      return props.slots?.sidebar ?? defaultSidebar;
    },
  });
  const layout = merge(linkItems, {
    props: merge(baseProps, {
      get tabs() {
        return tabs();
      },
      get aiChat() {
        return props.aiChat;
      },
    }),
    slots,
  });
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
            {props.aiChat && "panel" in props.aiChat && (
              <AIChatPanel
                open={props.aiChat.open}
                class={cn(
                  "[grid-area:right] xl:sticky xl:top-[calc(var(--fd-banner-height,0px)+--spacing(2))] xl:h-[calc(var(--fd-layout-height)---spacing(4))] xl:rounded-2xl xl:border xl:bg-fd-background xl:shadow-sm",
                  props.aiChat.open && "xl:me-2",
                )}
              >
                {props.aiChat.panel}
              </AIChatPanel>
            )}
          </div>
        </Provider>
      </TreeContextProvider>
    </LayoutContext>
  );
}
