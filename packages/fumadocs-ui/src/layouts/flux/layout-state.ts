import { createMemo, merge } from "solid-js";

import { baseSlots, getLayoutTabs, useLinkItems } from "@/layouts/shared";

import type { FluxLayoutContext } from "./context";
import type { DocsLayoutProps, DocsSlots } from "./index";

import { useFluxLayout } from "./context";
import { Container } from "./slots/container";
import {
  Sidebar,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "./slots/sidebar";
import { TabDropdown } from "./slots/tab-dropdown";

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

/** Resolves the slots and options that the parts of the layout read from context. */
function useLayoutState(props: DocsLayoutProps): FluxLayoutContext {
  const base = useBaseSlots(props);
  const tabs = createMemo(() => {
    const options = props.tabs ?? props.sidebar?.tabs;
    if (Array.isArray(options)) {
      return options;
    }
    return options === false ? [] : getLayoutTabs(props.tree, options);
  });
  const slots: DocsSlots = merge(base.baseSlots, {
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
  const slotProps = merge(base.baseProps, {
    get tabs() {
      return tabs();
    },
  });
  return merge(useLinkItems(props), { props: slotProps, slots });
}

export { useLayoutState };
