import type { ComponentProps, JSX } from "@solidjs/web";

import { createMemo, For, omit, Show } from "solid-js";

import { useTabsGroups, useTreePath } from "@/contexts/tree";
import { Link, usePathname } from "@/framework";
import { cn } from "@/utils/cn";

import type { LayoutTab } from "../shared";

import { isLayoutTabActive } from "../shared";

/** The tabs of the layout, in a row above the page. */
export function LayoutTabs(
  props: ComponentProps<"div"> & {
    tabs: LayoutTab[];
  },
): JSX.Element {
  const pathname = usePathname();
  const group = createMemo(() =>
    useTabsGroups(props.tabs).findLast(
      (item) => typeof item.active?.root !== "string",
    ),
  );
  const selected = createMemo(() => {
    const path = useTreePath();
    return group()?.options.findLast((option) =>
      isLayoutTabActive(option, path, pathname()),
    );
  });

  const rest = omit(props, "tabs");
  return (
    <Show when={group()}>
      {(current) => (
        <div
          {...rest}
          class={cn(
            "flex flex-row items-end gap-6 overflow-auto [grid-area:tabs]",
            props.class,
          )}
        >
          <For each={current().options}>
            {(tab) => (
              <Link
                {...tab.props}
                href={
                  typeof tab.props?.href === "string" ? tab.props.href : tab.url
                }
                class={cn(
                  "inline-flex border-b-2 border-transparent transition-colors items-center pb-1.5 font-medium gap-2 text-fd-muted-foreground text-sm text-nowrap hover:text-fd-accent-foreground",
                  tab.unlisted === true && selected() !== tab && "hidden",
                  selected() === tab && "border-fd-primary text-fd-primary",
                  tab.props?.class,
                )}
              >
                {tab.title}
              </Link>
            )}
          </For>
        </div>
      )}
    </Show>
  );
}
