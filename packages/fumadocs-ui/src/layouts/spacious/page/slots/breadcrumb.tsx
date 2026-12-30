import type { ComponentProps, JSX } from "@solidjs/web";

import { createMemo, For, omit, Show } from "solid-js";

import type { BreadcrumbOptions, BreadcrumbItem } from "@/breadcrumb";

import { getBreadcrumbItemsFromPath } from "@/breadcrumb";
import { useTreeContext, useTreePath } from "@/contexts/tree";
import { Link } from "@/framework";
import { cn } from "@/utils/cn";

export type BreadcrumbProps = BreadcrumbOptions & ComponentProps<"nav">;

/** Lists the breadcrumb of the current page. */
export function useBreadcrumbItems(
  options: BreadcrumbOptions = {},
): BreadcrumbItem[] {
  return getBreadcrumbItemsFromPath(
    useTreeContext().root,
    useTreePath(),
    options,
  );
}

/** Links to the folders above the current page. */
export function Breadcrumb(props: BreadcrumbProps): JSX.Element {
  const items = createMemo(() => useBreadcrumbItems(props));
  const rest = omit(props, "includeRoot", "includeSeparator", "includePage");

  return (
    <Show when={items().length > 0}>
      <nav
        {...rest}
        class={cn(
          "flex items-center gap-1.5 min-w-0 text-sm text-fd-muted-foreground",
          props.class,
        )}
      >
        <For each={items()}>
          {(item, i) => (
            <>
              <Show when={i() > 0}>
                <span class="shrink-0 text-fd-muted-foreground/50">/</span>
              </Show>
              <Show
                when={item.url}
                fallback={<span class="truncate">{item.name}</span>}
              >
                <Link
                  href={item.url}
                  class="truncate transition-colors hover:text-fd-accent-foreground"
                >
                  {item.name}
                </Link>
              </Show>
            </>
          )}
        </For>
      </nav>
    </Show>
  );
}
