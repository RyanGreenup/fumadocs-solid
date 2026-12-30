import type {
  Root as PageTreeRoot,
  Folder as PageTreeFolder,
  Item as PageTreeItem,
  Node as PageTreeNode,
} from "fumadocs-core/page-tree";

import { useTreeContext } from "@/contexts/tree";

const footerCache = new WeakMap<
  PageTreeRoot | PageTreeFolder,
  PageTreeItem[]
>();

/**
 * @returns a list of page tree items (linear), that you can obtain footer items
 */
export function useFooterItems(): PageTreeItem[] {
  const { root } = useTreeContext();
  const cached = footerCache.get(root);
  if (cached) {
    return cached;
  }

  const list: PageTreeItem[] = [];
  function onNode(node: PageTreeNode): void {
    if (node.type === "folder") {
      if (node.index) {
        onNode(node.index);
      }
      for (const child of node.children) {
        onNode(child);
      }
    } else if (node.type === "page" && node.external !== true) {
      list.push(node);
    }
  }

  for (const child of root.children) {
    onNode(child);
  }
  footerCache.set(root, list);
  return list;
}
