import type { JSX } from "@solidjs/web";
import type * as PageTree from "fumadocs-core/page-tree";

import {
  createTreeController,
  Tree,
  type TreeItemData,
} from "@ui-sdk/solid/tree";
import {
  type Component,
  createMemo,
  createSignal,
  For,
  onCleanup,
  onSettled,
  Show,
  untrack,
} from "solid-js";

import { useTreeContext, useTreePath } from "@/contexts/tree";
import { usePathname } from "@/framework";
import { isActive } from "@/utils/urls";

import * as Base from "./base";
import { useSidebar } from "./base";

interface TreeIndex {
  items: TreeItemData[];
  values: Map<PageTree.Node, string>;
  urls: Map<string, string>;
  pinned: string[];
}

function textOf(name: unknown): string {
  return typeof name === "string" ? name : "";
}

/** The page tree as ui-sdk tree data, so the tree knows rows it hasn't rendered. */
function indexTree(root: { children: PageTree.Node[] }): TreeIndex {
  const values = new Map<PageTree.Node, string>();
  const urls = new Map<string, string>();
  const pinned: string[] = [];
  function walk(nodes: PageTree.Node[], path: string): TreeItemData[] {
    const out: TreeItemData[] = [];
    nodes.forEach((node, i) => {
      if (node.type === "separator") return;
      if (node.type === "folder") {
        const value = node.$id ?? `${path}/${i}:${textOf(node.name)}`;
        values.set(node, value);
        if (node.collapsible === false) pinned.push(value);
        if (node.index) urls.set(value, node.index.url);
        out.push({
          value,
          label: textOf(node.name),
          href: node.index?.url,
          children: walk(node.children, value),
        });
        return;
      }
      values.set(node, node.url);
      urls.set(node.url, node.url);
      out.push({ value: node.url, label: textOf(node.name), href: node.url });
    });
    return out;
  }
  return { items: walk(root.children, ""), values, urls, pinned };
}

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

function initialExpanded(
  index: TreeIndex,
  root: { children: PageTree.Node[] },
  defaultOpenLevel: number,
  pathname: string,
): string[] {
  const open: string[] = [...index.pinned];
  function walk(nodes: PageTree.Node[], depth: number): boolean {
    let hasActive = false;
    for (const node of nodes) {
      if (node.type === "page") {
        if (isActive(node.url, pathname)) hasActive = true;
      } else if (node.type === "folder") {
        const value = index.values.get(node)!;
        const active =
          walk(node.children, depth + 1) ||
          (!!node.index && isActive(node.index.url, pathname));
        if (active || (node.defaultOpen ?? defaultOpenLevel >= depth))
          open.push(value);
        if (active) hasActive = true;
      }
    }
    return hasActive;
  }
  walk(root.children, 1);
  return open;
}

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
    const index = createMemo(() => indexTree(tree.root));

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
                value={index().values.get(node)}
                label={textOf(node.name)}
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
              value={index().values.get(node)}
              label={textOf(node.name)}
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

    const nodes = () => <For each={tree.root.children}>{renderNode}</For>;
    if (untrack(() => components.Folder || components.Item)) return nodes();

    const sidebar = useSidebar();
    const current = createMemo(() => {
      for (const [value, url] of index().urls)
        if (isActive(url, pathname())) return value;
      return null;
    });
    const [expanded, setExpandedRaw] = createSignal<string[]>(
      untrack(() =>
        initialExpanded(
          index(),
          tree.root,
          sidebar.defaultOpenLevel,
          pathname(),
        ),
      ),
    );
    const setExpanded = (next: string[]) =>
      setExpandedRaw([...new Set([...index().pinned, ...next])]);
    const controller = createTreeController();
    const handle: Base.SidebarTreeHandle = {
      controller,
      items: () => index().items,
      expanded,
      setExpanded,
      current,
    };
    let unregister: (() => void) | undefined;
    onSettled(() => {
      unregister = sidebar.registerTree(handle);
    });
    onCleanup(() => unregister?.());

    return (
      <Tree
        aria-label="Docs"
        mode="none"
        items={index().items}
        current={current()}
        expanded={expanded()}
        onExpandedChange={(next) => setExpanded(next)}
        controller={controller}
        class="contents"
      >
        <Base.SidebarTreeContext value={handle}>
          {nodes()}
        </Base.SidebarTreeContext>
      </Tree>
    );
  };
}
