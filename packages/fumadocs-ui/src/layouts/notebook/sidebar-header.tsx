import type { JSX } from "@solidjs/web";

import { SidebarIcon, X } from "@lucide/solid";
import { dynamic } from "@solidjs/web";
import { Show } from "solid-js";

import {
  SidebarCollapseTrigger,
  SidebarTrigger,
} from "@/components/sidebar/base";
import { SidebarTabsDropdown } from "@/components/sidebar/tabs/dropdown";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";

import type { SidebarProps } from "./slots/sidebar";

import { useNotebookLayout } from "./context";
import { SidebarBanner } from "./sidebar-parts";

/** The title, collapse button and tabs above the page tree. */
function SidebarHeader(
  props: Pick<SidebarProps, "banner" | "collapsible">,
): JSX.Element {
  const layout = useNotebookLayout();
  const NavTitle = dynamic(() => layout.slots.navTitle);
  return (
    <SidebarBanner content={props.banner}>
      <Show when={layout.props.nav?.mode !== "top"}>
        <div class="flex justify-between">
          <NavTitle class="inline-flex items-center gap-2.5 font-medium" />
          {layout.props.nav?.children}
          <Show when={props.collapsible !== false}>
            <SidebarCollapseTrigger
              class={buttonVariants({
                variant: "ghost",
                size: "icon-sm",
                class: "mt-px mb-auto text-fd-muted-foreground",
              })}
            >
              <SidebarIcon />
            </SidebarCollapseTrigger>
          </Show>
        </div>
      </Show>
      <Show when={layout.props.tabs.length > 0}>
        <SidebarTabsDropdown
          options={layout.props.tabs}
          class={cn(layout.props.tabMode === "navbar" && "lg:hidden")}
        />
      </Show>
    </SidebarBanner>
  );
}

/** The close button and tabs above the page tree in the drawer. */
function DrawerHeader(props: Pick<SidebarProps, "banner">): JSX.Element {
  const layout = useNotebookLayout();
  return (
    <SidebarBanner content={props.banner}>
      <SidebarTrigger
        class={buttonVariants({
          size: "icon-sm",
          variant: "ghost",
          class: "ms-auto text-fd-muted-foreground",
        })}
      >
        <X />
      </SidebarTrigger>
      <Show when={layout.props.tabs.length > 0}>
        <SidebarTabsDropdown options={layout.props.tabs} />
      </Show>
    </SidebarBanner>
  );
}

export { DrawerHeader, SidebarHeader };
