import { SidebarIcon } from "@lucide/solid";
import { dynamic, type ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

import { SidebarTrigger } from "@/components/sidebar/base";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";

import { useSpaciousLayout } from "..";

/** the mobile navbar */
export function Header(props: ComponentProps<"header">) {
  const { slots } = useSpaciousLayout();

  const Title = dynamic(() => slots.navTitle);
  return (
    <header
      id="nd-subnav"
      class={cn(
        "sticky top-(--fd-banner-height,0px) z-30 [grid-area:header] flex items-center h-(--fd-header-height) ps-4 pe-2.5 bg-fd-card md:hidden",
        props.class,
      )}
      {...omit(props, "class")}
    >
      <Title class="inline-flex items-center gap-2.5 me-auto font-semibold" />
      {slots.searchTrigger && (
        <slots.searchTrigger.sm hideIfDisabled class="p-2" />
      )}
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
