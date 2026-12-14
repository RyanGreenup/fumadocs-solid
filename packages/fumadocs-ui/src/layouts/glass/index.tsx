import type { DrawerController } from "@ui-sdk/solid/drawer";
import type * as PageTree from "fumadocs-core/page-tree";

import { dynamic } from "@solidjs/web";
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

import { Header, type HeaderProps } from "./slots/header";
import {
  drawerController,
  Sidebar,
  SidebarDrawer,
  SidebarProvider,
  useSidebar,
  type SidebarProps,
  type SidebarProviderProps,
  type SidebarDrawerProps,
} from "./slots/sidebar";

export interface DocsSlots extends BaseSlots {
  header: Component<HeaderProps>;
  sidebar: {
    main: Component<SidebarProps>;
    provider: Component<SidebarProviderProps>;
    use: typeof useSidebar;
    drawer: Component<SidebarDrawerProps>;
    drawerController: DrawerController<unknown, unknown>;
  };
}

export interface DocsLayoutProps extends BaseLayoutProps {
  tree: PageTree.Root;
  tabs?: LayoutTab[] | GetLayoutTabsOptions | false;
  aiChat?: AIChatOptions;
  slots?: Partial<DocsSlots>;
  sidebar?: Omit<SidebarProviderProps, "children">;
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

export function useGlassLayout() {
  return useContext(LayoutContext);
}

const { useBaseSlots } = baseSlots({
  useProps() {
    return useGlassLayout().props;
  },
});

const defaultSidebar = {
  drawerController,
  use: useSidebar,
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
            {props.aiChat && "panel" in props.aiChat && (
              <AIChatPanel
                open={props.aiChat.open}
                class="[grid-area:right/right-margin/right/right] justify-self-end xl:sticky xl:top-[calc(var(--fd-header-height)+--spacing(2))] xl:h-[calc(100dvh-var(--fd-header-height)---spacing(4))] xl:me-2 xl:rounded-2xl xl:border xl:bg-fd-popover xl:shadow-sm"
              >
                {props.aiChat.panel}
              </AIChatPanel>
            )}
          </div>
        </TreeContextProvider>
      </Provider>
    </LayoutContext>
  );
}

export {
  DocsLayout as GlassLayout,
  type DocsLayoutProps as GlassLayoutProps,
  type DocsSlots as GlassSlots,
};
