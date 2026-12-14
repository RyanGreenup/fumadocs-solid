import type { TOCItemType } from "fumadocs-core/toc";

import { dynamic } from "@solidjs/web";
import { createFileRoute, notFound } from "@tanstack/solid-router";
import { createServerFn } from "@tanstack/solid-start";
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  ViewOptionsPopover,
} from "fumadocs-ui/layouts/docs/page";
import { createMemo, lazyModule, type Component } from "solid-js";

import { mdxComponents } from "@/components/mdx";
import { getPageImageUrl, gitConfig } from "@/lib/shared";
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

export const Route = createFileRoute("/_docs/docs/$")({
  component: Page,
  loader: async ({ params }) => {
    const data = await serverLoader({ data: params._splat?.split("/") ?? [] });
    await pages[data.path].preload();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [{ property: "og:image", content: loaderData.imageUrl }]
      : [],
  }),
});

const serverLoader = createServerFn({ method: "GET" })
  .validator((slugs: string[]) => slugs)
  .handler(({ data: slugs }) => {
    const page = source.getPage(slugs);
    if (!page) throw notFound();
    return {
      path: `/content/docs/${page.path}`,
      title: page.data.title,
      description: page.data.description,
      markdownUrl: `${page.url}.md`,
      imageUrl: getPageImageUrl(page).url,
    };
  });

function Page() {
  const data = Route.useLoaderData();
  const page = createMemo(() => {
    const load = pages[data().path];
    return load.peek() ?? load();
  });
  const Body = dynamic(() => page().default);
  return (
    <DocsPage toc={page().toc}>
      <DocsTitle>{data().title}</DocsTitle>
      <DocsDescription>{data().description}</DocsDescription>
      <div class="flex flex-row gap-2 items-center border-b -mt-4 pb-6">
        <MarkdownCopyButton markdownUrl={data().markdownUrl} />
        <ViewOptionsPopover
          markdownUrl={data().markdownUrl}
          githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}${encodeURI(data().path)}`}
        />
      </div>
      <DocsBody>
        <Body components={mdxComponents} />
      </DocsBody>
    </DocsPage>
  );
}
