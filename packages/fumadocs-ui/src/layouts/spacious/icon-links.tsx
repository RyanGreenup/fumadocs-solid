import type { JSX } from "@solidjs/web";

import { For, Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { LinkItem } from "@/layouts/shared";
import { cn } from "@/utils/cn";

import { useSpaciousLayout } from "./context";

/** The icon links of the layout. */
function IconLinks(props: { class?: string }): JSX.Element {
  const layout = useSpaciousLayout();
  return (
    <For each={layout.menuItems}>
      {(item) => (
        <Show when={item.type === "icon" ? item : undefined} keyed>
          {(link) => (
            <LinkItem
              item={link}
              aria-label={link.label}
              class={cn(
                buttonVariants({ variant: "ghost", size: "icon-sm" }),
                props.class,
              )}
            >
              {link.icon}
            </LinkItem>
          )}
        </Show>
      )}
    </For>
  );
}

export { IconLinks };
