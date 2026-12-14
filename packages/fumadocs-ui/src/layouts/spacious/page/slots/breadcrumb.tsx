import type { ComponentProps } from "@solidjs/web";

import { createMemo, For, omit, Show } from "solid-js";

import {
  type BreadcrumbOptions,
  getBreadcrumbItemsFromPath,
} from "@/breadcrumb";
import { useTreeContext, useTreePath } from "@/contexts/tree";
import { Link } from "@/framework";
import { cn } from "@/utils/cn";

export type BreadcrumbProps = BreadcrumbOptions & ComponentProps<"nav">;

export function useBreadcrumbItems(options: BreadcrumbOptions = {}) {
  return getBreadcrumbItemsFromPath(
    useTreeContext().root,
    useTreePath(),
    options,
  );
}

export function Breadcrumb(props: BreadcrumbProps) {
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
              {i() > 0 && (
                <span class="shrink-0 text-fd-muted-foreground/50">/</span>
              )}
              {item.url ? (
                <Link
                  href={item.url}
                  class="truncate transition-colors hover:text-fd-accent-foreground"
                >
                  {item.name}
                </Link>
              ) : (
                <span class="truncate">{item.name}</span>
              )}
            </>
          )}
        </For>
      </nav>
    </Show>
  );
}
