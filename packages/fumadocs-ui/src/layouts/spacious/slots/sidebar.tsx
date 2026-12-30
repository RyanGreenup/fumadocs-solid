import type { ComponentProps, JSX } from "@solidjs/web";

import { SidebarIcon } from "@lucide/solid";
import { dynamic } from "@solidjs/web";
import { omit, Show } from "solid-js";

import type { SidebarProviderProps as BaseSidebarProviderProps } from "@/components/sidebar/base";

import {
  SidebarProvider as BaseSidebarProvider,
  useSidebar,
  SidebarCollapseTrigger,
} from "@/components/sidebar/base";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";

import { useSpaciousLayout } from "../context";
import { SidebarViewport } from "../sidebar-viewport";
import { TabsMenus } from "../tabs-menu";

type SidebarProviderProps = Omit<BaseSidebarProviderProps, "collapsible">;

type SidebarProps = ComponentProps<"aside">;

/** Holds the state of the sidebar. */
function SidebarProvider(props: SidebarProviderProps): JSX.Element {
  return <BaseSidebarProvider {...props} />;
}

/** The desktop sidebar. */
function Sidebar(props: SidebarProps): JSX.Element {
  const sidebar = useSidebar();
  const { slots } = useSpaciousLayout();
  const Title = dynamic(() => slots.navTitle);
  const rest = omit(props, "class");
  return (
    <Show when={sidebar.mode === "full"}>
      <aside
        id="nd-sidebar"
        data-collapsed={String(sidebar.collapsed)}
        inert={sidebar.collapsed}
        class={cn(
          "[grid-area:sidebar] sticky top-(--fd-banner-height,0px) z-20 flex h-(--fd-layout-height) overflow-clip text-sm md:layout:[--fd-sidebar-width:268px] max-md:hidden",
          // keep a gutter in place of the collapsed sidebar
          sidebar.collapsed && "md:layout:[--fd-sidebar-col:--spacing(2)]",
          props.class,
        )}
        {...rest}
      >
        <div
          class={cn(
            "flex flex-col shrink-0 w-(--fd-sidebar-width) transition-[opacity,translate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
            sidebar.collapsed && "-translate-x-3 opacity-0 rtl:translate-x-3",
          )}
        >
          <div class="flex items-center gap-2 h-(--fd-header-height) my-2 ps-5.5 pe-3">
            <Title class="inline-flex items-center gap-2 min-w-0 me-auto text-[0.9375rem] font-semibold" />
            <SidebarCollapseTrigger
              class={cn(
                buttonVariants({ variant: "ghost", size: "icon-sm" }),
                "size-8 text-fd-muted-foreground",
              )}
            >
              <SidebarIcon />
            </SidebarCollapseTrigger>
          </div>
          <div class="flex flex-col gap-2 px-3 empty:hidden">
            <TabsMenus />
            <Show when={slots.searchTrigger} keyed>
              {(searchTrigger) => (
                <searchTrigger.full
                  hideIfDisabled
                  class="h-10 gap-3 rounded-xl ps-[calc(--spacing(2.5)-1px)] pe-2 [&_svg]:shrink-0"
                />
              )}
            </Show>
          </div>
          <SidebarViewport />
        </div>
      </aside>
    </Show>
  );
}

export type { SidebarProviderProps, SidebarProps };
export { SidebarProvider, Sidebar };
export { SidebarDrawer } from "../sidebar-drawer";
