import type { ComponentProps, JSX } from "@solidjs/web";

import { ChevronRight } from "@lucide/solid";
import { createMemo, For, omit, Show } from "solid-js";

import type { BreadcrumbOptions } from "@/breadcrumb";

import { getBreadcrumbItemsFromPath } from "@/breadcrumb";
import { useTreeContext, useTreePath } from "@/contexts/tree";
import { Link } from "@/framework";
import { cn } from "@/utils/cn";

export type BreadcrumbProps = BreadcrumbOptions & ComponentProps<"div">;

/** Links to the folders above the current page. */
export function Breadcrumb(props: BreadcrumbProps): JSX.Element {
  const items = createMemo(() =>
    getBreadcrumbItemsFromPath(useTreeContext().root, useTreePath(), props),
  );
  const rest = omit(props, "includeRoot", "includeSeparator", "includePage");

  return (
    <Show when={items().length > 0}>
      <div
        {...rest}
        class={cn(
          "flex items-center gap-1.5 text-sm text-fd-muted-foreground",
          props.class,
        )}
      >
        <For each={items()}>
          {(item, i) => {
            const label = (): string =>
              cn(
                "truncate",
                i() === items().length - 1 && "text-fd-primary font-medium",
              );
            return (
              <>
                <Show when={i() > 0}>
                  <ChevronRight class="size-3.5 shrink-0" />
                </Show>
                <Show
                  when={item.url}
                  fallback={<span class={label()}>{item.name}</span>}
                >
                  <Link
                    href={item.url}
                    class={cn(label(), "transition-opacity hover:opacity-80")}
                  >
                    {item.name}
                  </Link>
                </Show>
              </>
            );
          }}
        </For>
      </div>
    </Show>
  );
}
