import type { JSX } from "@solidjs/web";

import { SidebarIcon } from "@lucide/solid";
import { Show } from "solid-js";

import { useSidebar, SidebarCollapseTrigger } from "@/components/sidebar/base";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";

/** The button that brings back a collapsed sidebar. */
function ExpandSidebar(): JSX.Element {
  const sidebar = useSidebar();
  return (
    <Show when={sidebar.collapsed}>
      <SidebarCollapseTrigger
        class={cn(
          buttonVariants({ variant: "ghost", size: "icon-sm" }),
          "-ms-2 size-8 text-fd-muted-foreground",
        )}
      >
        <SidebarIcon />
      </SidebarCollapseTrigger>
    </Show>
  );
}

export { ExpandSidebar };
