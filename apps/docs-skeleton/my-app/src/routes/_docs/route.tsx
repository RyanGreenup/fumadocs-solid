import type { JSX } from "@solidjs/web";
import type { Root } from "fumadocs-core/page-tree";

import { createFileRoute, Outlet, useLoaderData } from "@tanstack/solid-router";
import { createServerFn } from "@tanstack/solid-start";

import { DocsLayout } from "@/components/ai/layout";
import { baseOptions } from "@/lib/layout.shared";
import { source } from "@/lib/source";

// This source uses plain frontmatter, not framework elements, for all labels.
type TextTree<T> = {
  [K in keyof T]: K extends "name" | "description" | "icon"
    ? string
    : TextTree<T[K]>;
};

const labels = new Set(["name", "description", "icon"]);

function hasTextLabels(node: object): boolean {
  return Object.entries(node).every(([key, value]: [string, unknown]) => {
    if (labels.has(key)) {
      return value === undefined || typeof value === "string";
    }
    return typeof value !== "object" || value === null || hasTextLabels(value);
  });
}

const isTextTree = (tree: Root): tree is TextTree<Root> => hasTextLabels(tree);

const serverLoader = createServerFn({ method: "GET" }).handler(() => {
  const tree = source.getPageTree();
  if (!isTextTree(tree)) {
    throw new TypeError("Expected plain text labels in the page tree");
  }
  return tree;
});

function Layout(): JSX.Element {
  const tree = useLoaderData({ from: "/_docs" });
  return (
    <DocsLayout
      {...baseOptions()}
      tree={tree()}
      sidebar={{ defaultOpenLevel: 1 }}
    >
      <Outlet />
    </DocsLayout>
  );
}

export const Route = createFileRoute("/_docs")({
  component: Layout,
  loader: () => serverLoader(),
  staleTime: Infinity,
});
