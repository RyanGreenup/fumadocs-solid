import type { JSX } from "@solidjs/web";

import { For } from "solid-js";

import type { LinkItemType } from "@/layouts/shared";

import { buttonVariants } from "@/components/ui/button";
import { LinkItem } from "@/layouts/shared";
import { cn } from "@/utils/cn";

/** The icon links in the footer of the sidebar. */
export function SidebarIconLinks(props: {
  items: Extract<LinkItemType, { type: "icon" }>[];
  mobile?: boolean;
}): JSX.Element {
  return (
    <For each={props.items}>
      {(item, i) => (
        <LinkItem
          item={item}
          class={cn(
            buttonVariants({ size: "icon-sm", variant: "ghost" }),
            "lg:hidden",
            props.mobile === true && "text-fd-muted-foreground",
            props.mobile === true &&
              i() === props.items.length - 1 &&
              "me-auto",
          )}
          aria-label={item.label}
        >
          {item.icon}
        </LinkItem>
      )}
    </For>
  );
}
