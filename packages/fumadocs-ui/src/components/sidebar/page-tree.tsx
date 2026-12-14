import type { JSX } from "@solidjs/web";
import type * as PageTree from "fumadocs-core/page-tree";

import { type Component, For, Show } from "solid-js";

import { useTreeContext, useTreePath } from "@/contexts/tree";
import { usePathname } from "@/framework";
import { isActive } from "@/utils/urls";

import type * as Base from "./base";

export interface SidebarPageTreeComponents {
  Item: Component<{ item: PageTree.Item }>;
  Folder: Component<{ item: PageTree.Folder; children: JSX.Element }>;
  Separator: Component<{ item: PageTree.Separator }>;
}

type InternalComponents = Pick<
  typeof Base,
  | "SidebarSeparator"
  | "SidebarFolder"
  | "SidebarFolderLink"
  | "SidebarFolderContent"
  | "SidebarFolderTrigger"
  | "SidebarItem"
>;

export function createPageTreeRenderer({
  SidebarFolder,
  SidebarFolderContent,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarSeparator,
  SidebarItem,
}: InternalComponents) {
  return function SidebarPageTree(
    components: Partial<SidebarPageTreeComponents>,
  ) {
    const tree = useTreeContext();
    const pathname = usePathname();

    function renderNode(node: PageTree.Node): JSX.Element {
      if (node.type === "separator") {
        return (
          <Show
            when={components.Separator}
            keyed
            fallback={
              <SidebarSeparator>
                {node.icon as JSX.Element}
                {node.name as JSX.Element}
              </SidebarSeparator>
            }
          >
            {(Separator) => <Separator item={node} />}
          </Show>
        );
      }

      if (node.type === "folder") {
        return (
          <Show
            when={components.Folder}
            keyed
            fallback={
              <SidebarFolder
                collapsible={node.collapsible}
                active={useTreePath().includes(node)}
                defaultOpen={node.defaultOpen}
              >
                <Show
                  when={node.index}
                  keyed
                  fallback={
                    <SidebarFolderTrigger>
                      {node.icon as JSX.Element}
                      {node.name as JSX.Element}
                    </SidebarFolderTrigger>
                  }
                >
                  {(index) => (
                    <SidebarFolderLink
                      href={index.url}
                      active={isActive(index.url, pathname())}
                      external={index.external}
                    >
                      {node.icon as JSX.Element}
                      {node.name as JSX.Element}
                    </SidebarFolderLink>
                  )}
                </Show>
                <SidebarFolderContent>
                  <For each={node.children}>{renderNode}</For>
                </SidebarFolderContent>
              </SidebarFolder>
            }
          >
            {(Folder) => (
              <Folder item={node}>
                <For each={node.children}>{renderNode}</For>
              </Folder>
            )}
          </Show>
        );
      }

      return (
        <Show
          when={components.Item}
          keyed
          fallback={
            <SidebarItem
              href={node.url}
              external={node.external}
              active={isActive(node.url, pathname())}
              icon={node.icon as JSX.Element}
            >
              {node.name as JSX.Element}
            </SidebarItem>
          }
        >
          {(Item) => <Item item={node} />}
        </Show>
      );
    }

    return <For each={tree.root.children}>{renderNode}</For>;
  };
}
