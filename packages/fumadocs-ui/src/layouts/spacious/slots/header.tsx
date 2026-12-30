import type { ComponentProps, JSX } from "@solidjs/web";

import { SidebarIcon } from "@lucide/solid";
import { dynamic } from "@solidjs/web";
import { omit, Show } from "solid-js";

import { SidebarTrigger } from "@/components/sidebar/base";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";

import { useSpaciousLayout } from "../context";

/** the mobile navbar */
export function Header(props: ComponentProps<"header">): JSX.Element {
  const { slots } = useSpaciousLayout();

  const Title = dynamic(() => slots.navTitle);
  const rest = omit(props, "class");
  return (
    <header
      id="nd-subnav"
      class={cn(
        "sticky top-(--fd-banner-height,0px) z-30 [grid-area:header] flex items-center h-(--fd-header-height) ps-4 pe-2.5 bg-fd-card md:hidden",
        props.class,
      )}
      {...rest}
    >
      <Title class="inline-flex items-center gap-2.5 me-auto font-semibold" />
      <Show when={slots.searchTrigger} keyed>
        {(searchTrigger) => <searchTrigger.sm hideIfDisabled class="p-2" />}
      </Show>
      <SidebarTrigger
        class={buttonVariants({
          variant: "ghost",
          size: "icon-sm",
          class: "p-2",
        })}
      >
        <SidebarIcon />
      </SidebarTrigger>
    </header>
  );
}
