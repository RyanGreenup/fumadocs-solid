import type { ComponentProps, JSX } from "@solidjs/web";

import { createDrawerController } from "@ui-sdk/solid/drawer";
import { omit, Show } from "solid-js";

import { cn } from "@/utils/cn";

import { useGlassLayout } from "../context";
import { LayoutTabsDropdown } from "../layout-tabs";
import { SidebarHeader } from "../sidebar-header";
import { useSidebar } from "../sidebar-state";
import { SidebarViewport } from "../sidebar-viewport";

const drawerController = createDrawerController<unknown, unknown>();

type SidebarProps = ComponentProps<"aside">;

/** The desktop sidebar. */
function Sidebar(props: SidebarProps): JSX.Element {
  const layout = useGlassLayout();
  const sidebar = useSidebar();
  const rest = omit(props, "class", "children");
  return (
    <aside
      id="nd-sidebar"
      inert={sidebar.collapsed}
      class={cn(
        "sticky flex flex-col transition-transform [grid-area:left] my-2 ms-2 z-30 top-2 border rounded-2xl bg-fd-popover/80 text-fd-popover-foreground text-sm backdrop-blur-sm shadow-sm h-[calc(100dvh---spacing(4))] max-md:hidden md:layout:[--fd-left-width:280px]",
        sidebar.collapsed &&
          "w-[calc(280px---spacing(2))] -translate-x-[280px] md:layout:[--fd-left-width:0px]",
        props.class,
      )}
      {...rest}
    >
      <SidebarHeader />
      <Show when={layout.props.tabs.length > 0}>
        <LayoutTabsDropdown
          tabs={layout.props.tabs}
          class="min-w-0 bg-fd-secondary text-fd-secondary-foreground rounded-xl px-2.5 py-2 [&_svg]:size-4 border rounded-xl shadow-sm mx-2 mt-2.5 empty:hidden"
        />
      </Show>
      <SidebarViewport />
      {props.children}
    </aside>
  );
}

export type { SidebarProps };
export { drawerController, Sidebar };
export type { SidebarProviderProps } from "../sidebar-state";
export { SidebarProvider, useSidebar } from "../sidebar-state";
export type { SidebarDrawerProps } from "../sidebar-drawer";
export { SidebarDrawer } from "../sidebar-drawer";
