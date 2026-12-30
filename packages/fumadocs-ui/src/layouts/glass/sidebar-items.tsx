import type { JSX } from "@solidjs/web";
import type { Node as PageTreeNode } from "fumadocs-core/page-tree";

import { For, Show } from "solid-js";

import type { LinkItemType, IconItemType } from "@/layouts/shared";

import { useTreeContext, useTreePath } from "@/contexts/tree";
import { usePathname, Link } from "@/framework";
import { isLinkItemActive } from "@/layouts/shared";
import { cva } from "@/utils/cva";
import { solidNode } from "@/utils/solid-node";

import { useGlassLayout } from "./context";
import { SidebarGroup } from "./sidebar-group";

const itemTriggerVariants = cva(
  "inline-flex items-center gap-2 rounded-lg px-2.5 py-2 md:py-1.5 [&_svg]:size-4 outline-hidden focus-visible:ring-2 focus-visible:ring-fd-ring",
  {
    variants: {
      active: {
        true: "bg-fd-primary/10 text-fd-primary",
        false:
          "text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground",
      },
    },
  },
);

/** The links of the layout, then the page tree. */
function SidebarItems(): JSX.Element {
  const layout = useGlassLayout();
  const tree = useTreeContext();
  return (
    <>
      <For each={layout.menuItems}>
        {(item) => (
          <Show when={item.type === "icon" ? undefined : item} keyed>
            {(link) => <SidebarLinkItem item={link} />}
          </Show>
        )}
      </For>
      <For each={tree.root.children}>{renderNode}</For>
    </>
  );
}

function SidebarLinkItem(props: {
  item: Exclude<LinkItemType, IconItemType>;
}): JSX.Element {
  const pathname = usePathname();
  return (
    <Show when={props.item} keyed>
      {(item) => {
        if (item.type === "custom") {
          return <div>{item.children}</div>;
        }
        if (item.type === "menu") {
          return (
            <SidebarGroup
              url={item.url}
              external={item.external}
              active={isLinkItemActive(item, pathname())}
              title={item.text}
              icon={item.icon}
              shouldOpen
            >
              <For each={item.items}>
                {(child) => <SidebarLinkItem item={child} />}
              </For>
            </SidebarGroup>
          );
        }
        return (
          <SidebarItem
            url={item.url}
            external={item.external}
            active={isLinkItemActive(item, pathname())}
          >
            {item.icon}
            {item.text}
          </SidebarItem>
        );
      }}
    </Show>
  );
}

function renderNode(node: PageTreeNode): JSX.Element {
  if (node.type === "page") {
    return (
      <SidebarItem
        url={node.url}
        external={node.external}
        active={isNodeInPath(node, useTreePath())}
      >
        {solidNode(node.icon)}
        {solidNode(node.name)}
      </SidebarItem>
    );
  }
  if (node.type === "folder") {
    return (
      <SidebarGroup
        url={node.index?.url}
        external={node.index?.external}
        active={node.index ? isNodeInPath(node.index, useTreePath()) : false}
        title={solidNode(node.name)}
        icon={solidNode(node.icon)}
        collapsible={node.collapsible}
        shouldOpen={
          (node.defaultOpen ?? true) || isNodeInPath(node, useTreePath())
        }
      >
        <For each={node.children}>{renderNode}</For>
      </SidebarGroup>
    );
  }
  return (
    <p class="mt-4 w-full px-2.5 py-1.5 font-medium inline-flex items-center gap-2 [&_svg]:size-4 empty:hidden first:mt-0">
      {solidNode(node.icon)}
      {solidNode(node.name)}
    </p>
  );
}

function SidebarItem(props: {
  url: string;
  external?: boolean;
  active: boolean;
  children: JSX.Element;
}): JSX.Element {
  const layout = useGlassLayout();
  return (
    <Link
      href={props.url}
      external={props.external}
      aria-current={props.active ? "page" : undefined}
      class={itemTriggerVariants({ active: props.active })}
      onClick={() => {
        layout.slots.sidebar.drawerController.close();
      }}
    >
      {props.children}
    </Link>
  );
}

function isNodeInPath(node: PageTreeNode, path: PageTreeNode[]): boolean {
  return path.some(
    (other) =>
      other === node || (node.$id !== undefined && other.$id === node.$id),
  );
}

export { SidebarItems };
