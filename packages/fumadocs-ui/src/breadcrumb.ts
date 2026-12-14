import type { JSX } from "@solidjs/web";
import type { BreadcrumbOptions } from "fumadocs-core/breadcrumb";

import {
  findPath,
  type Folder,
  type Node,
  type Root,
} from "fumadocs-core/page-tree";

import { normalize } from "@/utils/urls";

export type { BreadcrumbOptions };

export function searchPath(nodes: Node[], url: string) {
  const pathname = normalize(url);
  return findPath(
    nodes,
    (node) => node.type === "page" && node.url === pathname,
  );
}

export function getBreadcrumbItemsFromPath(
  _tree: Root | Folder,
  path: Node[],
  options: BreadcrumbOptions = {},
) {
  const items: { name: JSX.Element; url?: string }[] = [];
  for (const [index, node] of path.entries()) {
    // Fumadocs types page names for its React renderer. Solid trees supply Solid children.
    const name = node.name as JSX.Element;
    if (node.type === "folder") {
      if (node.root) {
        items.length = 0;
        if (!options.includeRoot) continue;
      } else if (node.index && node.index === path[index + 1]) continue;
      const url =
        node.root && typeof options.includeRoot === "object"
          ? options.includeRoot.url
          : node.index?.url;
      items.push({ name, url });
    } else if (node.type === "page" && options.includePage) {
      items.push({ name, url: node.url });
    } else if (
      node.type === "separator" &&
      node.name &&
      options.includeSeparator
    ) {
      items.push({ name });
    }
  }
  return items;
}
