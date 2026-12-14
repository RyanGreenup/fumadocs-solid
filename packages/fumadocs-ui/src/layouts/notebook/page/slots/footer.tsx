import type { ComponentProps, JSX } from "@solidjs/web";
import type * as PageTree from "fumadocs-core/page-tree";

import { ChevronLeft, ChevronRight } from "@lucide/solid";
import { createMemo, omit, Show } from "solid-js";

import { Link, usePathname } from "@/framework";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";
import { isActive } from "@/utils/urls";
import { useFooterItems } from "@/utils/use-footer-items";

type Item = Pick<PageTree.Item, "name" | "description" | "url">;

export interface FooterProps extends ComponentProps<"div"> {
  /**
   * Items including information for the next and previous page
   */
  items?: {
    previous?: Item;
    next?: Item;
  };
}

export function Footer(props: FooterProps) {
  const pathname = usePathname();
  const links = createMemo(() => {
    if (props.items) return props.items;
    const items = useFooterItems();
    const idx = items.findIndex((item) => isActive(item.url, pathname()));
    if (idx === -1) return {};
    return { previous: items[idx - 1], next: items[idx + 1] };
  });

  return (
    <>
      <div
        {...omit(props, "items", "children")}
        class={cn(
          "@container grid gap-4",
          links().previous && links().next ? "grid-cols-2" : "grid-cols-1",
          props.class,
        )}
      >
        <Show when={links().previous}>
          {(item) => <FooterItem item={item()} index={0} />}
        </Show>
        <Show when={links().next}>
          {(item) => <FooterItem item={item()} index={1} />}
        </Show>
      </div>
      {props.children}
    </>
  );
}

function FooterItem(props: { item: Item; index: 0 | 1 }) {
  return (
    <Link
      href={props.item.url}
      class={cn(
        "flex flex-col gap-2 rounded-lg border p-4 text-sm transition-colors hover:bg-fd-accent/80 hover:text-fd-accent-foreground @max-lg:col-span-full",
        props.index === 1 && "text-end",
      )}
    >
      <div
        class={cn(
          "inline-flex items-center gap-1.5 font-medium",
          props.index === 1 && "flex-row-reverse",
        )}
      >
        {props.index === 0 ? (
          <ChevronLeft class="-mx-1 size-4 shrink-0 rtl:rotate-180" />
        ) : (
          <ChevronRight class="-mx-1 size-4 shrink-0 rtl:rotate-180" />
        )}
        <p>{props.item.name as JSX.Element}</p>
      </div>
      <p class="text-fd-muted-foreground truncate">
        {(props.item.description as JSX.Element) ??
          (props.index === 0 ? t("Previous Page") : t("Next Page"))}
      </p>
    </Link>
  );
}
