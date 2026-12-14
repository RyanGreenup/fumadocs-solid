import type * as PageTree from "fumadocs-core/page-tree";

import { createFileRoute, Outlet } from "@tanstack/solid-router";
import { createServerFn } from "@tanstack/solid-start";

import { DocsLayout } from "@/components/ai/layout";
import { baseOptions } from "@/lib/layout.shared";
import { source } from "@/lib/source";

export const Route = createFileRoute("/_docs")({
  component: Layout,
  loader: () => serverLoader(),
  staleTime: Infinity,
});

// This source uses plain frontmatter, not framework elements, for all labels.
type TextTree<T> = {
  [K in keyof T]: K extends "name" | "description" | "icon"
    ? string
    : TextTree<T[K]>;
};

const serverLoader = createServerFn({ method: "GET" }).handler(
  () => source.getPageTree() as TextTree<PageTree.Root>,
);

function Layout() {
  const tree = Route.useLoaderData();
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
