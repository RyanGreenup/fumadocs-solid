import type * as PageTree from "fumadocs-core/page-tree";

import { Languages } from "@lucide/solid";
import { dynamic, type ComponentProps, type JSX } from "@solidjs/web";
import {
  type Component,
  createContext,
  createMemo,
  merge,
  useContext,
  For,
  omit,
} from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { useSearchContext } from "@/contexts/search";
import { TreeContextProvider } from "@/contexts/tree";
import {
  type BaseLayoutProps,
  baseSlots,
  type BaseSlots,
  type BaseSlotsProps,
  getLayoutTabs,
  type GetLayoutTabsOptions,
  type LayoutTab,
  useLinkItems,
} from "@/layouts/shared";
import { LinkItem, type LinkItemType } from "@/layouts/shared";
import { cn } from "@/utils/cn";

import { Container } from "./slots/container";
import {
  SidebarProvider,
  Sidebar,
  SidebarTrigger,
  useSidebar,
  type SidebarProviderProps,
  type SidebarProps,
} from "./slots/sidebar";
import { TabDropdown, type TabDropdownProps } from "./slots/tab-dropdown";

export interface DocsSlots extends BaseSlots {
  container: Component<ComponentProps<"div">>;
  tabDropdown: Component<TabDropdownProps>;
  sidebar: {
    provider: Component<SidebarProviderProps>;
    trigger: Component<ComponentProps<"button">>;
    root: Component<SidebarProps>;
    useSidebar: () => {
      collapsed: boolean;
      open: boolean;
      setOpen: (v: boolean) => void;
    };
  };
}

export interface DocsLayoutProps extends BaseLayoutProps {
  tree: PageTree.Root;
  sidebar?: SidebarOptions;
  tabs?: LayoutTab[] | GetLayoutTabsOptions | false;
  slots?: Partial<DocsSlots>;
  renderNavigationPanel?: (props: NavigationPanelProps) => JSX.Element;

  containerProps?: ComponentProps<"div">;
}

interface SidebarOptions extends SidebarProps, SidebarProviderProps {
  enabled?: boolean;
  /**
   * @deprecated use layout-level `tabs` instead.
   */
  tabs?: LayoutTab[] | GetLayoutTabsOptions | false;
}

const LayoutContext = createContext<{
  props: BaseSlotsProps;
  menuItems: LinkItemType[];
  navItems: LinkItemType[];
  slots: DocsSlots;
}>();

export function useFluxLayout() {
  return useContext(LayoutContext);
}

const { useBaseSlots } = baseSlots({
  useProps() {
    return useFluxLayout().props;
  },
});

const defaultSidebar = {
  root: Sidebar,
  provider: SidebarProvider,
  trigger: SidebarTrigger,
  useSidebar,
};

export function DocsLayout(props: DocsLayoutProps) {
  const linkItems = useLinkItems(props);
  const { baseSlots, baseProps } = useBaseSlots(props);
  const tabs = createMemo(() => {
    const options = props.tabs ?? props.sidebar?.tabs;
    if (Array.isArray(options)) return options;
    return options === false ? [] : getLayoutTabs(props.tree, options);
  });
  const slots: DocsSlots = merge(baseSlots, {
    get container() {
      return props.slots?.container ?? Container;
    },
    get tabDropdown() {
      return props.slots?.tabDropdown ?? TabDropdown;
    },
    get sidebar() {
      return props.slots?.sidebar ?? defaultSidebar;
    },
  });
  const layout = merge(linkItems, { props: baseProps, slots });
  const Provider = dynamic(() => slots.sidebar.provider);
  const Root = dynamic(() => slots.sidebar.root);
  const Trigger = dynamic(() => slots.sidebar.trigger);
  const LayoutContainer = dynamic(() => slots.container);
  const Dropdown = dynamic(() => slots.tabDropdown);
  const NavTitle = dynamic(() => slots.navTitle);
  const Panel = dynamic(() => props.renderNavigationPanel ?? NavigationPanel);

  return (
    <LayoutContext value={layout}>
      <TreeContextProvider tree={props.tree}>
        <Provider
          defaultOpenLevel={props.sidebar?.defaultOpenLevel}
          prefetch={props.sidebar?.prefetch}
        >
          <LayoutContainer {...props.containerProps}>
            {props.children}
          </LayoutContainer>
          <Panel
            head={
              <>
                <NavTitle class="inline-flex items-center gap-2.5 text-sm font-semibold" />
                {props.nav?.children}
              </>
            }
            tabDropdown={
              tabs().length > 0 && <Dropdown class="flex-1" tabs={tabs()} />
            }
            tool={
              <>
                {slots.languageSelect && (
                  <slots.languageSelect.root>
                    <Languages class="size-4.5" />
                  </slots.languageSelect.root>
                )}
                {slots.searchTrigger && (
                  <slots.searchTrigger.sm hideIfDisabled class="rounded-lg" />
                )}
                <Trigger
                  class={buttonVariants({
                    variant: "ghost",
                    size: "icon-sm",
                    class: "overflow-hidden",
                  })}
                />
                {slots.themeSwitch && (
                  <slots.themeSwitch class="p-1 h-full ms-1 rounded-xl bg-fd-muted *:rounded-lg" />
                )}
              </>
            }
            link={
              <For
                each={linkItems.menuItems.filter(
                  (item) => item.type === "icon",
                )}
              >
                {(item) => (
                  <LinkItem
                    item={item}
                    class={buttonVariants({
                      size: "icon-sm",
                      variant: "ghost",
                    })}
                    aria-label={item.label}
                  >
                    {item.icon}
                  </LinkItem>
                )}
              </For>
            }
          />
          {props.sidebar?.enabled !== false && (
            <Root
              {...omit(
                props.sidebar ?? {},
                "enabled",
                "tabs",
                "defaultOpenLevel",
                "prefetch",
              )}
            />
          )}
        </Provider>
      </TreeContextProvider>
    </LayoutContext>
  );
}

export interface NavigationPanelProps {
  head: JSX.Element;
  tabDropdown: JSX.Element;
  tool: JSX.Element;
  link: JSX.Element;
}

export function NavigationPanel(
  props: NavigationPanelProps &
    Omit<ComponentProps<"div">, "children"> & {
      children?: (defaultChildren: JSX.Element) => JSX.Element;
    },
) {
  const search = useSearchContext();
  const content = () => (
    <>
      <div class="flex flex-row items-center ps-2.5 p-1 gap-2 min-h-11">
        {props.head}
        <div id="flux-layout-slot" class="flex-1" />
      </div>
      <div class="flex flex-row gap-1.5 overflow-x-auto overflow-y-hidden p-2 sm:p-1">
        <div class="flex flex-row items-center gap-2 min-w-0 flex-1">
          {props.tabDropdown}
        </div>
        <div class="flex flex-row items-center text-fd-muted-foreground border-x px-0.5 empty:hidden">
          {props.link}
        </div>
        <div class="flex flex-row items-center text-fd-muted-foreground empty:hidden">
          {props.tool}
        </div>
      </div>
    </>
  );
  return (
    <div
      data-flux-navigation-panel=""
      {...omit(props, "head", "tabDropdown", "link", "tool", "children")}
      class={cn(
        "fixed left-0 right-0 bottom-0 mx-auto z-40 bg-fd-popover text-fd-popover-foreground border-t shadow-lg transition-[translate,scale,opacity] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1),cubic-bezier(0.34,1.56,0.64,1),cubic-bezier(0.25,0.1,0.35,1)] motion-reduce:transition-none sm:bottom-6 sm:rounded-2xl sm:border sm:max-w-[380px]",
        search.open && "translate-y-5 scale-90 opacity-80",
        props.class,
      )}
    >
      {props.children ? props.children(content()) : content()}
    </div>
  );
}
