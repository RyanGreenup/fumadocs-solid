import type { JSX } from "@solidjs/web";
import type { BreadcrumbOptions } from "fumadocs-core/breadcrumb";
import type { Folder, Node, Root } from "fumadocs-core/page-tree";

import { findPath } from "fumadocs-core/page-tree";

import { solidNode } from "@/utils/solid-node";
import { normalize } from "@/utils/urls";

interface BreadcrumbItem {
  name: JSX.Element;
  url?: string;
}

/**
 * Finds the nodes leading to the page at `url`, or `null` when there is none.
 */
function searchPath(nodes: Node[], url: string): Node[] | null {
  const pathname = normalize(url);
  return findPath(
    nodes,
    (node) => node.type === "page" && node.url === pathname,
  );
}

/** The breadcrumb entry of a folder, or nothing when the next page is its index. */
function folderItem(
  node: Folder,
  next: Node | undefined,
  { includeRoot }: BreadcrumbOptions,
): BreadcrumbItem[] {
  const isRoot = Boolean(node.root);
  if (isRoot && (includeRoot === undefined || includeRoot === false)) {
    return [];
  }
  if (!isRoot && node.index && node.index === next) {
    return [];
  }
  const url =
    isRoot && typeof includeRoot === "object"
      ? includeRoot.url
      : node.index?.url;
  return [{ name: solidNode(node.name), url }];
}

/**
 * Lists the breadcrumb entries for a path through the page tree. A root folder
 * starts the list again, so only entries inside the innermost root remain.
 */
function getBreadcrumbItemsFromPath(
  _tree: Root | Folder,
  path: Node[],
  options: BreadcrumbOptions = {},
): BreadcrumbItem[] {
  const start = path.findLastIndex(
    (node) => node.type === "folder" && Boolean(node.root),
  );
  return path.slice(Math.max(start, 0)).flatMap((node, index, scope) => {
    if (node.type === "folder") {
      return folderItem(node, scope[index + 1], options);
    }
    const name = solidNode(node.name);
    if (node.type === "page") {
      return options.includePage === true ? [{ name, url: node.url }] : [];
    }
    return Boolean(node.name) && options.includeSeparator === true
      ? [{ name }]
      : [];
  });
}

export type { BreadcrumbItem };
export { searchPath, getBreadcrumbItemsFromPath };
export type { BreadcrumbOptions } from "fumadocs-core/breadcrumb";
