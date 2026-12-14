import type { ComponentProps } from "@solidjs/web";

import {
  type Component,
  createContext,
  createMemo,
  dynamicComponent,
  For,
  merge,
  omit,
  Show,
  useContext,
} from "solid-js";

import type { LinkItemType } from "@/layouts/shared";

import {
  TreeContextProvider,
  useTabsGroups,
  useTreePath,
} from "@/contexts/tree";
import { Link, usePathname } from "@/framework";
import { cn } from "@/utils/cn";
import { useIsScrollTop } from "@/utils/use-is-scroll-top";

import type { DocsLayoutProps } from ".";

import {
  baseSlots,
  isLayoutTabActive,
  useLinkItems,
  type LayoutTab,
  type BaseSlots,
  type BaseSlotsProps,
} from "../shared";
import { AIChatPanel, AIChatTrigger, SkipToContent } from "../shared/client";
import { Container } from "./slots/container";
import { DocsKeyboard } from "./keyboard";
import { Header } from "./slots/header";
import {
  Sidebar,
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
    useSidebar: () => {
      collapsed: boolean;
      open: boolean;
      setOpen: (v: boolean) => void;
    };
  };
}

const { useBaseSlots } = baseSlots({
  useProps() {
    return useDocsLayout().props;
  },
});

interface SlotsProps extends BaseSlotsProps<DocsLayoutProps> {
  tabs: LayoutTab[];
  tabMode: NonNullable<DocsLayoutProps["tabMode"]>;
  aiChat?: DocsLayoutProps["aiChat"];
}

const LayoutContext = createContext<{
  props: SlotsProps;
  isNavTransparent: boolean;
  navItems: LinkItemType[];
  menuItems: LinkItemType[];
  slots: DocsSlots;
} | null>(null);

export function useIsDocsLayout() {
  return useContext(LayoutContext) !== null;
}

export function useDocsLayout() {
  const context = useContext(LayoutContext);
  if (!context)
    throw new Error(
      "Please use <DocsPage /> (`fumadocs-ui/layouts/docs/page`) under <DocsLayout /> (`fumadocs-ui/layouts/docs`).",
    );
  return context;
}

const defaultSidebar = {
  provider: SidebarProvider,
  root: Sidebar,
  trigger: SidebarTrigger,
  useSidebar,
};

export function LayoutBody(
  props: Omit<DocsLayoutProps, "tabs"> & {
    tabs: LayoutTab[];
  },
) {
  const sidebarEnabled = createMemo(() => props.sidebar?.enabled !== false);
  const isTop = useIsScrollTop({
    get enabled() {
      return props.nav?.transparentMode === "top";
    },
  });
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
  const context = merge(useLinkItems(props), {
    props: merge(baseProps, {
      get tabMode() {
        return props.tabMode ?? "auto";
      },
      get tabs() {
        return props.tabs;
      },
      get aiChat() {
        return props.aiChat;
      },
    }),
    slots,
    get isNavTransparent() {
      const mode = props.nav?.transparentMode;
      return mode === "top" ? (isTop() ?? true) : mode === "always";
    },
  });
  const Provider = dynamicComponent(() => slots.sidebar.provider);
  const Layout = dynamicComponent(() => slots.container);
  const Nav = dynamicComponent(
    () => props.nav?.enabled !== false && slots.header,
  );
  const SidebarRoot = dynamicComponent(() => slots.sidebar.root);

  return (
    <TreeContextProvider tree={props.tree}>
      <LayoutContext value={context}>
        <Provider
          defaultOpenLevel={props.sidebar?.defaultOpenLevel}
          prefetch={props.sidebar?.prefetch}
          collapsible={sidebarEnabled() && props.sidebar?.collapsible}
        >
          <Layout {...props.containerProps}>
            <SkipToContent />
            <Show when={props.keyboard !== false}>
              <DocsKeyboard />
            </Show>
            <Nav />
            <Show when={sidebarEnabled()}>
              {props.sidebar?.component ?? (
                <SidebarRoot
                  {...omit(
                    props.sidebar ?? {},
                    "enabled",
                    "defaultOpenLevel",
                    "prefetch",
                    "component",
                  )}
                />
              )}
            </Show>
            {props.tabMode === "top" && props.tabs.length > 0 && (
              <LayoutTabs
                tabs={props.tabs}
                class="z-10 bg-fd-background border-b px-6 pt-3 xl:px-8 max-md:hidden"
              />
            )}
            {props.children}
            <Show when={props.aiChat && "panel" in props.aiChat}>
              <AIChatPanel
                open={props.aiChat!.open}
                class="[grid-area:toc] justify-self-end xl:sticky xl:top-(--fd-docs-row-1) xl:h-[calc(var(--fd-docs-height)-var(--fd-docs-row-1))] xl:border-s"
              >
                {props.aiChat!.panel}
              </AIChatPanel>
            </Show>
            <Show when={props.aiChat?.trigger}>
              <AIChatTrigger
                open={props.aiChat!.open}
                onOpenChange={props.aiChat!.onOpenChange}
              />
            </Show>
          </Layout>
        </Provider>
      </LayoutContext>
    </TreeContextProvider>
  );
}

function LayoutTabs(
  props: ComponentProps<"div"> & {
    tabs: LayoutTab[];
  },
) {
  const pathname = usePathname();
  const group = createMemo(() =>
    useTabsGroups(props.tabs).findLast(
      (group) => typeof group.active?.root !== "string",
    ),
  );
  const selected = createMemo(() => {
    const path = useTreePath();
    return group()?.options.findLast((option) =>
      isLayoutTabActive(option, path, pathname()),
    );
  });

  return (
    <Show when={group()}>
      {(current) => (
        <div
          {...omit(props, "tabs")}
          class={cn(
            "flex flex-row items-end gap-6 overflow-auto [grid-area:tabs]",
            props.class,
          )}
        >
          <For each={current().options}>
            {(tab) => (
              <Link
                {...tab.props}
                href={
                  typeof tab.props?.href === "string" ? tab.props.href : tab.url
                }
                class={cn(
                  "inline-flex border-b-2 border-transparent transition-colors items-center pb-1.5 font-medium gap-2 text-fd-muted-foreground text-sm text-nowrap hover:text-fd-accent-foreground",
                  tab.unlisted && selected() !== tab && "hidden",
                  selected() === tab && "border-fd-primary text-fd-primary",
                  tab.props?.class,
                )}
              >
                {tab.title}
              </Link>
            )}
          </For>
        </div>
      )}
    </Show>
  );
}
