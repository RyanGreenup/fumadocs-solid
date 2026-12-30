import type { JSX } from "@solidjs/web";

import { For, createMemo } from "solid-js";

import type { SidebarPageTreeComponents } from "@/components/sidebar/page-tree";

import { SidebarViewport } from "@/components/sidebar/base";
import { buttonVariants } from "@/components/ui/button";
import { LinkItem } from "@/layouts/shared";
import { cn } from "@/utils/cn";

import { useDocsLayout } from "./context";
import { SidebarLinkItem, SidebarPageTree } from "./sidebar-items";

/** The icon links of the layout. */
function IconLinks(props: { class?: string }): JSX.Element {
  const layout = useDocsLayout();
  return (
    <For each={layout.menuItems.filter((item) => item.type === "icon")}>
      {(item) => (
        <LinkItem
          item={item}
          class={buttonVariants({
            size: "icon-sm",
            variant: "ghost",
            class: props.class,
          })}
          aria-label={item.label}
        >
          {item.icon}
        </LinkItem>
      )}
    </For>
  );
}

/** The links of the layout above the page tree. */
function SidebarLinks(props: {
  components?: Partial<SidebarPageTreeComponents>;
}): JSX.Element {
  const layout = useDocsLayout();
  const links = createMemo(() =>
    layout.menuItems.filter((item) => item.type !== "icon"),
  );
  return (
    <SidebarViewport>
      <For each={links()}>
        {(item, i) => (
          <SidebarLinkItem
            item={item}
            class={cn(i() === links().length - 1 && "mb-4")}
          />
        )}
      </For>
      <SidebarPageTree {...props.components} />
    </SidebarViewport>
  );
}

export { IconLinks, SidebarLinks };
