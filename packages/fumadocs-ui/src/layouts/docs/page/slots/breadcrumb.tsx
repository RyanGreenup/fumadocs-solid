import type { ComponentProps } from "@solidjs/web";

import { ChevronRight } from "@lucide/solid";
import { createMemo, For, omit, Show } from "solid-js";

import {
  type BreadcrumbOptions,
  getBreadcrumbItemsFromPath,
} from "@/breadcrumb";
import { useTreePath, useTreeContext } from "@/contexts/tree";
import { Link } from "@/framework";
import { cn } from "@/utils/cn";

export type BreadcrumbProps = BreadcrumbOptions & ComponentProps<"div">;

export function Breadcrumb(props: BreadcrumbProps) {
  const tree = useTreeContext();
  const items = createMemo(() =>
    getBreadcrumbItemsFromPath(tree.root, useTreePath(), props),
  );

  return (
    <Show when={items().length > 0}>
      <div
        {...omit(props, "includeRoot", "includePage", "includeSeparator")}
        class={cn(
          "flex items-center gap-1.5 text-sm text-fd-muted-foreground",
          props.class,
        )}
      >
        <For each={items()}>
          {(item, i) => {
            const classes = createMemo(() =>
              cn(
                "truncate",
                i() === items().length - 1 && "text-fd-primary font-medium",
              ),
            );
            return (
              <>
                {i() !== 0 && <ChevronRight class="size-3.5 shrink-0" />}
                {item.url ? (
                  <Link
                    href={item.url}
                    class={cn(classes(), "transition-opacity hover:opacity-80")}
                  >
                    {item.name}
                  </Link>
                ) : (
                  <span class={classes()}>{item.name}</span>
                )}
              </>
            );
          }}
        </For>
      </div>
    </Show>
  );
}
