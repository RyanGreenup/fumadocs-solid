import { dynamic, type ComponentProps } from "@solidjs/web";
import {
  type Component,
  createContext,
  merge,
  useContext,
  omit,
} from "solid-js";

import { TreeContextProvider } from "@/contexts/tree";
import { type LinkItemType } from "@/layouts/shared";
import { useIsScrollTop } from "@/utils/use-is-scroll-top";

import { type DocsLayoutProps } from ".";
import {
  baseSlots,
  type BaseSlots,
  type BaseSlotsProps,
  type LayoutTab,
  useLinkItems,
} from "../shared";
import { AIChatPanel, AIChatTrigger, SkipToContent } from "../shared/client";
import { Container } from "./slots/container";
import { Header } from "./slots/header";
import {
  Sidebar,
  SidebarCollapseTrigger,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
  type SidebarProps,
  type SidebarProviderProps,
} from "./slots/sidebar";

export interface DocsSlots extends BaseSlots {
  container: Component<ComponentProps<"div">>;
  header: Component<ComponentProps<"header">>;
  sidebar: {
    provider: Component<SidebarProviderProps>;
    root: Component<SidebarProps>;
    trigger: Component<ComponentProps<"button">>;
    collapseTrigger: Component<ComponentProps<"button">>;
    useSidebar: () => {
      collapsed: boolean;
      open: boolean;
      setOpen: (V: boolean) => void;
    };
  };
}

const { useBaseSlots } = baseSlots({
  useProps() {
    return useNotebookLayout().props;
  },
});

interface SlotsProps extends BaseSlotsProps<DocsLayoutProps> {
  sidebar: SidebarProps;
  tabMode: NonNullable<DocsLayoutProps["tabMode"]>;
  tabs: LayoutTab[];
  aiChat?: DocsLayoutProps["aiChat"];
}

const LayoutContext = createContext<{
  props: SlotsProps;
  isNavTransparent: boolean;
  navItems: LinkItemType[];
  menuItems: LinkItemType[];
  slots: DocsSlots;
}>();

export function useNotebookLayout() {
  return useContext(LayoutContext);
}

const defaultSidebar = {
  provider: SidebarProvider,
  root: Sidebar,
  trigger: SidebarTrigger,
  collapseTrigger: SidebarCollapseTrigger,
  useSidebar,
};

export function LayoutBody(
  props: Omit<DocsLayoutProps, "tabs"> & { tabs: LayoutTab[] },
) {
  const isTop = useIsScrollTop({
    get enabled() {
      return props.nav?.transparentMode === "top";
    },
  });
  const linkItems = useLinkItems(props);
  const { baseSlots, baseProps } = useBaseSlots(props);
  const slots: DocsSlots = merge(baseSlots, {
    get header() {
      return props.slots?.header ?? Header;
    },
    get container() {
      return props.slots?.container ?? Container;
    },
    get sidebar() {
      return props.slots?.sidebar ?? defaultSidebar;
    },
  });
  const layout = merge(linkItems, {
    props: merge(baseProps, {
      get nav() {
        return props.nav;
      },
      get tabs() {
        return props.tabs;
      },
      get tabMode() {
        return props.tabMode ?? "sidebar";
      },
      get sidebar() {
        return omit(
          props.sidebar ?? {},
          "defaultOpenLevel",
          "prefetch",
          "tabs",
        );
      },
      get aiChat() {
        return props.aiChat;
      },
    }),
    get isNavTransparent() {
      const mode = props.nav?.transparentMode;
      return mode === "top" ? (isTop() ?? true) : mode === "always";
    },
    slots,
  });
  const Provider = dynamic(() => slots.sidebar.provider);
  const Root = dynamic(() => slots.sidebar.root);
  const LayoutContainer = dynamic(() => slots.container);
  const LayoutHeader = dynamic(() => slots.header);

  return (
    <TreeContextProvider tree={props.tree}>
      <LayoutContext value={layout}>
        <Provider
          defaultOpenLevel={props.sidebar?.defaultOpenLevel}
          prefetch={props.sidebar?.prefetch}
          collapsible={props.sidebar?.collapsible}
        >
          <LayoutContainer {...props.containerProps}>
            <SkipToContent />
            {props.nav?.enabled !== false && <LayoutHeader />}
            <Root {...layout.props.sidebar} />
            {props.children}
            {props.aiChat && "panel" in props.aiChat && (
              <AIChatPanel
                open={props.aiChat.open}
                class="[grid-area:toc] justify-self-end xl:sticky xl:max-w-full xl:top-(--fd-docs-row-3) xl:h-[calc(var(--fd-docs-height)-var(--fd-docs-row-3))] xl:border-s"
              >
                {props.aiChat.panel}
              </AIChatPanel>
            )}
            {props.aiChat?.trigger && <AIChatTrigger {...props.aiChat} />}
          </LayoutContainer>
        </Provider>
      </LayoutContext>
    </TreeContextProvider>
  );
}
