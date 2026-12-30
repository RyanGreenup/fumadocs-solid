import type { ComponentProps } from "@solidjs/web";
import type { Component } from "solid-js";

import { merge, omit } from "solid-js";

import { useIsScrollTop } from "@/utils/use-is-scroll-top";

import type { DocsLayoutProps } from ".";
import type { BaseSlots, LayoutTab } from "../shared";
import type { NotebookLayoutContext } from "./context";
import type { SidebarProviderProps, SidebarProps } from "./slots/sidebar";

import { baseSlots, useLinkItems } from "../shared";
import { useNotebookLayout } from "./context";
import { Container } from "./slots/container";
import { Header } from "./slots/header";
import {
  SidebarProvider,
  Sidebar,
  SidebarTrigger,
  SidebarCollapseTrigger,
  useSidebar,
} from "./slots/sidebar";

interface DocsSlots extends BaseSlots {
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

const defaultSidebar = {
  provider: SidebarProvider,
  root: Sidebar,
  trigger: SidebarTrigger,
  collapseTrigger: SidebarCollapseTrigger,
  useSidebar,
};

type LayoutBodyProps = Omit<DocsLayoutProps, "tabs"> & { tabs: LayoutTab[] };

/** Resolves the slots and options that the parts of the layout read from context. */
function useLayoutState(props: LayoutBodyProps): NotebookLayoutContext {
  const isTop = useIsScrollTop({
    get enabled() {
      return props.nav?.transparentMode === "top";
    },
  });
  const base = useBaseSlots(props);
  const slots: DocsSlots = merge(base.baseSlots, {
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
  const slotProps = merge(base.baseProps, {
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
      return omit(props.sidebar ?? {}, "defaultOpenLevel", "prefetch", "tabs");
    },
    get aiChat() {
      return props.aiChat;
    },
  });
  return merge(useLinkItems(props), {
    props: slotProps,
    get isNavTransparent() {
      const mode = props.nav?.transparentMode;
      return mode === "top" ? (isTop() ?? true) : mode === "always";
    },
    slots,
  });
}

export type { LayoutBodyProps, DocsSlots };
export { useLayoutState };
