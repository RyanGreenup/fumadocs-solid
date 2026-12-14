import type { ComponentProps, JSX } from "@solidjs/web";
import type * as PageTree from "fumadocs-core/page-tree";

import { ArrowLeftIcon, ArrowRightIcon } from "@lucide/solid";
import { createMemo, omit, Show } from "solid-js";

import { Link, usePathname } from "@/framework";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";
import { isActive } from "@/utils/urls";
import { useFooterItems } from "@/utils/use-footer-items";

type Item = Pick<PageTree.Item, "name" | "description" | "url">;

export interface FooterProps extends ComponentProps<"nav"> {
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
    <Show when={links().previous || links().next}>
      <nav
        {...omit(props, "items")}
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

function FooterItem(props: { item: Item; next: boolean }) {
  return (
    <Link
      href={props.item.url}
      class={cn(
        "group flex flex-col gap-1 rounded-2xl border p-4 text-sm transition-colors hover:bg-fd-accent/40 @max-md:col-span-full",
        props.next && "col-start-2 items-end text-end",
      )}
    >
      <span class="inline-flex items-center gap-1.5 text-fd-muted-foreground">
        {!props.next && (
          <ArrowLeftIcon class="size-3.5 transition-transform group-hover:-translate-x-0.5 rtl:rotate-180" />
        )}
        {props.next ? t("Next Page") : t("Previous Page")}
        {props.next && (
          <ArrowRightIcon class="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
        )}
      </span>
      <span class="font-medium">{props.item.name as JSX.Element}</span>
    </Link>
  );
}
