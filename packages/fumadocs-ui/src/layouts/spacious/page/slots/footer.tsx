import type { ComponentProps, JSX } from "@solidjs/web";
import type { Item as PageTreeItem } from "fumadocs-core/page-tree";

import { ArrowLeftIcon, ArrowRightIcon } from "@lucide/solid";
import { createMemo, omit, Show } from "solid-js";

import { Link, usePathname } from "@/framework";
import { cn } from "@/utils/cn";
import { solidNode } from "@/utils/solid-node";
import { t } from "@/utils/t";
import { isActive } from "@/utils/urls";
import { useFooterItems } from "@/utils/use-footer-items";

type Item = Pick<PageTreeItem, "name" | "description" | "url">;

interface FooterProps extends ComponentProps<"nav"> {
  /**
   * Items including information for the next and previous page
   */
  items?: {
    previous?: Item;
    next?: Item;
  };
}

/** Links to the previous and next page. */
function Footer(props: FooterProps): JSX.Element {
  const pathname = usePathname();
  const links = createMemo(() => {
    if (props.items) {
      return props.items;
    }
    const items = useFooterItems();
    const idx = items.findIndex((item) => isActive(item.url, pathname()));
    if (idx === -1) {
      return {};
    }
    return { previous: items[idx - 1], next: items[idx + 1] };
  });

  const rest = omit(props, "items");
  return (
    <Show when={links().previous ?? links().next}>
      <nav
        {...rest}
        class={cn("@container grid grid-cols-2 gap-3 mt-8", props.class)}
      >
        <Show when={links().previous}>
          {(item) => <FooterItem item={item()} next={false} />}
        </Show>
        <Show when={links().next}>
          {(item) => <FooterItem item={item()} next />}
        </Show>
      </nav>
    </Show>
  );
}

function FooterItem(props: { item: Item; next: boolean }): JSX.Element {
  return (
    <Link
      href={props.item.url}
      class={cn(
        "group flex flex-col gap-1 rounded-2xl border p-4 text-sm transition-colors hover:bg-fd-accent/40 @max-md:col-span-full",
        props.next && "col-start-2 items-end text-end",
      )}
    >
      <span class="inline-flex items-center gap-1.5 text-fd-muted-foreground">
        <Show when={!props.next}>
          <ArrowLeftIcon class="size-3.5 transition-transform group-hover:-translate-x-0.5 rtl:rotate-180" />
        </Show>
        {props.next ? t("Next Page") : t("Previous Page")}
        <Show when={props.next}>
          <ArrowRightIcon class="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
        </Show>
      </span>
      <span class="font-medium">{solidNode(props.item.name)}</span>
    </Link>
  );
}

export type { FooterProps };
export { Footer };
