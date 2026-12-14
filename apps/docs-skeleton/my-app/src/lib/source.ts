import type { StructuredData } from "fumadocs-core/mdx-plugins/remark-structure";
import type { MetaData, PageData, Source } from "fumadocs-core/source";
import { llms } from "fumadocs-core/source/llms";
import { loader } from "fumadocs-core/source/static";
import { docsRoute } from "./shared";

interface DocumentData {
  frontmatter: PageData & { title: string };
  structuredData: StructuredData;
  extractedReferences: { href: string }[];
  _markdown: string;
}

// The Fumadocs macro's client and server runtimes both create React elements.
// Index the compiler's static exports here and load the Solid bodies by path in the route.
const documents = import.meta.glob<DocumentData>("/content/docs/**/*.{md,mdx}", { eager: true });
const metadata = import.meta.glob<MetaData>("/content/docs/**/meta.json", {
  eager: true,
  import: "default",
});
const base = "/content/docs/";
const pages = Object.entries(documents).map(([path, doc]) => ({
  type: "page" as const,
  path: path.slice(base.length),
  data: {
    ...doc.frontmatter,
    structuredData: doc.structuredData,
    extractedReferences: doc.extractedReferences,
    markdown: doc._markdown,
  },
}));
const metas = Object.entries(metadata).map(([path, data]) => ({
  type: "meta" as const,
  path: path.slice(base.length),
  data,
}));

export const source = loader<
  Source<{ pageData: (typeof pages)[number]["data"]; metaData: MetaData }>
>({
  source: { files: [...pages, ...metas] },
  baseUrl: docsRoute,
});

export const docsLlms = llms(source, {
  renderPage: (page) => `# ${page.data.title} (${page.url})\n\n${page.data.markdown}`,
});
