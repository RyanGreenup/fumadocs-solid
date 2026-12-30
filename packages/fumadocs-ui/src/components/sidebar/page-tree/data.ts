import type { TreeItemData } from "@ui-sdk/solid/tree";
import type { Node as PageTreeNode } from "fumadocs-core/page-tree";

import { isActive } from "@/utils/urls";

interface TreeIndex {
  items: TreeItemData[];
  values: Map<PageTreeNode, string>;
  urls: Map<string, string>;
  pinned: string[];
}

/** The text of a name, for typing ahead to an item. */
function textOf(name: unknown): string {
  return typeof name === "string" ? name : "";
}

/** The page tree as ui-sdk tree data, so the tree knows rows it hasn't rendered. */
function indexTree(root: { children: PageTreeNode[] }): TreeIndex {
  const values = new Map<PageTreeNode, string>();
  const urls = new Map<string, string>();
  const pinned: string[] = [];
  function walk(nodes: PageTreeNode[], path: string): TreeItemData[] {
    return nodes.flatMap((node, i): TreeItemData[] => {
      if (node.type === "separator") {
        return [];
      }
      const label = textOf(node.name);
      if (node.type === "page") {
        values.set(node, node.url);
        urls.set(node.url, node.url);
        return [{ value: node.url, label, href: node.url }];
      }
      const value = node.$id ?? `${path}/${i}:${label}`;
      values.set(node, value);
      if (node.collapsible === false) {
        pinned.push(value);
      }
      if (node.index) {
        urls.set(value, node.index.url);
      }
      const children = walk(node.children, value);
      return [{ value, label, href: node.index?.url, children }];
    });
  }
  return { items: walk(root.children, ""), values, urls, pinned };
}

/** The folders that start open: pinned ones, the active path and the default levels. */
function initialExpanded(
  index: TreeIndex,
  root: { children: PageTreeNode[] },
  {
    defaultOpenLevel,
    pathname,
  }: { defaultOpenLevel: number; pathname: string },
): string[] {
  const open: string[] = [...index.pinned];
  /** Opens the folders below a node, and tells whether it leads to the current page. */
  function visit(node: PageTreeNode, depth: number): boolean {
    if (node.type !== "folder") {
      return node.type === "page" && isActive(node.url, pathname);
    }
    const inside = node.children.map((child) => visit(child, depth + 1));
    const active =
      inside.includes(true) ||
      (node.index !== undefined && isActive(node.index.url, pathname));
    const value = index.values.get(node);
    if (
      value !== undefined &&
      (active || (node.defaultOpen ?? defaultOpenLevel >= depth))
    ) {
      open.push(value);
    }
    return active;
  }
  for (const node of root.children) {
    visit(node, 1);
  }
  return open;
}

export type { TreeIndex };
export { textOf, initialExpanded, indexTree };
