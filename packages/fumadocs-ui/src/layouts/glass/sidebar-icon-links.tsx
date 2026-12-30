import type { JSX } from "@solidjs/web";

import { For, Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/framework";
import { cn } from "@/utils/cn";

import { useGlassLayout } from "./context";

/** The icon links of the layout. */
function IconLinks(): JSX.Element {
  const layout = useGlassLayout();
  return (
    <For each={layout.menuItems}>
      {(item) => (
        <Show when={item.type === "icon" ? item : undefined} keyed>
          {(link) => (
            <Link
              href={link.url}
              external={link.external}
              aria-label={link.label}
              class={cn(
                buttonVariants({ variant: "ghost", size: "icon-sm" }),
                "text-fd-muted-foreground",
              )}
              onClick={() => {
                layout.slots.sidebar.drawerController.close();
              }}
            >
              {link.icon}
            </Link>
          )}
        </Show>
      )}
    </For>
  );
}

export { IconLinks };
