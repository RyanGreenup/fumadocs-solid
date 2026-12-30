import type { JSX } from "@solidjs/web";
import type { TOCItemType } from "fumadocs-core/toc";
import type { Component } from "solid-js";

import { dynamic } from "@solidjs/web";
import {
  createFileRoute,
  Link,
  notFound,
  rootRouteId,
  useLoaderData,
} from "@tanstack/solid-router";
import { createServerFn } from "@tanstack/solid-start";
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  PageBreadcrumb,
  ViewOptionsPopover,
} from "fumadocs-ui/layouts/docs/page";
import { createMemo, lazyModule } from "solid-js";

import { mdxComponents } from "@/components/mdx";
import { appName, getPageImageUrl, gitConfig } from "@/lib/shared";
import { source } from "@/lib/source";

interface DocumentModule {
  default: Component<{ components: typeof mdxComponents }>;
  toc: TOCItemType[];
}

const modules = import.meta.glob<DocumentModule>("/content/docs/**/*.{md,mdx}");
const pages = Object.fromEntries(
  // Vite's manifest keys are project-relative, unlike absolute glob keys.
  Object.entries(modules).map(
    ([path, load]) => [path, lazyModule(load, path.slice(1))] as const,
  ),
);

function pageNotFound(): never {
  notFound({ routeId: rootRouteId, throw: true });
  // `notFound` does not say in its type that it throws.
  throw new Error("Page not found");
}

const serverLoader = createServerFn({ method: "GET" })
  .validator((slugs: string[]) => slugs)
  .handler(({ data: slugs }) => {
    const page = source.getPage(slugs) ?? pageNotFound();
    return {
      path: `/content/docs/${page.path}`,
      title: page.data.title,
      description: page.data.description,
      markdownUrl: `${page.url}.md`,
      imageUrl: getPageImageUrl(page).url,
    };
  });

function Page(): JSX.Element {
  const data = useLoaderData({ from: "/_docs/docs/$" });
  const page = createMemo(() => {
    const load = pages[data().path];
    return load.peek() ?? load();
  });
  const Body = dynamic(() => page().default);
  return (
    <DocsPage
      toc={page().toc}
      breadcrumb={{ enabled: false }}
      footer={{ class: "docs-pager" }}
    >
      <header class="docs-intro">
        <div class="docs-toolbar">
          <nav aria-label="Breadcrumb" class="docs-path">
            <Link to="/docs/$" params={{ _splat: "" }}>
              <img src="/home/book.png" width="24" height="24" alt="" />
              Docs
            </Link>
            <PageBreadcrumb />
          </nav>
          <div class="docs-actions">
            <MarkdownCopyButton markdownUrl={data().markdownUrl} />
            <ViewOptionsPopover
              markdownUrl={data().markdownUrl}
              githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}${encodeURI(data().path)}`}
            />
          </div>
        </div>
        <DocsTitle class="docs-title">{data().title}</DocsTitle>
        <DocsDescription class="mb-0 mt-3">
          {data().description}
        </DocsDescription>
      </header>
      <DocsBody>
        <Body components={mdxComponents} />
      </DocsBody>
    </DocsPage>
  );
}

export const Route = createFileRoute("/_docs/docs/$")({
  component: Page,
  loader: async ({ params: { _splat: path } }) => {
    const data = await serverLoader({ data: path?.split("/") ?? [] });
    await pages[data.path].preload();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.title} · ${appName}` },
          { name: "description", content: loaderData.description },
          { property: "og:title", content: loaderData.title },
          { property: "og:image", content: loaderData.imageUrl },
        ]
      : [],
  }),
});
