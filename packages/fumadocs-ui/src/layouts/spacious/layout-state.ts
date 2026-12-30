import { createMemo, merge } from "solid-js";

import { baseSlots, getLayoutTabs, useLinkItems } from "@/layouts/shared";

import type { SpaciousLayoutContext } from "./context";
import type { DocsLayoutProps, DocsSlots } from "./index";

import { useSpaciousLayout } from "./context";
import { HeaderActions } from "./slots/actions";
import { Header } from "./slots/header";
import { SidebarProvider, Sidebar, SidebarDrawer } from "./slots/sidebar";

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

/** Resolves the slots and options that the parts of the layout read from context. */
function useLayoutState(props: DocsLayoutProps): SpaciousLayoutContext {
  const base = useBaseSlots(props);
  const tabs = createMemo(() => {
    const options = props.tabs;
    if (Array.isArray(options)) {
      return options;
    }
    if (options === false) {
      return [];
    }
    return getLayoutTabs(props.tree, {
      transform: (option) => option,
      ...options,
    });
  });
  const slots: DocsSlots = merge(base.baseSlots, {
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
  const slotProps = merge(base.baseProps, {
    get tabs() {
      return tabs();
    },
    get aiChat() {
      return props.aiChat;
    },
  });
  return merge(useLinkItems(props), {
    props: slotProps,
    slots,
  });
}

export { useLayoutState };
