import type { ProcessorOptions } from "@mdx-js/mdx";

import { createProcessor } from "@mdx-js/mdx";
import {
  rehypeCode,
  rehypeHeading,
  rehypeToc,
  remarkCodeTab,
  remarkGfm,
  remarkHeading,
  remarkImage,
  remarkNpm,
  remarkShow,
  remarkStructure,
} from "fumadocs-core/mdx-plugins";
import { remarkInclude } from "fumadocs-core/mdx-plugins/remark-include";
import { remarkLLMs } from "fumadocs-core/mdx-plugins/remark-llms";
import { resolve } from "node:path";
import { VFile } from "vfile";

import {
  checkExports,
  exportMetadata,
  extractReferences,
  parseDocument,
} from "./metadata";
import { previewImages, previewMedia } from "./preview-media";
import { solidMdxTags } from "./solid-mdx-tags";
import { captureFences, stampLines } from "./source-lines";

/** Grammars that Shiki's mdx grammar embeds lazily (ESM, JSX and frontmatter). */
const MDX_EMBEDDED_LANGS = ["mdx", "tsx", "yaml", "toml"];

type Format = "md" | "mdx";
type MdxProcessor = ReturnType<typeof createProcessor>;
export type ProcessDocument = (
  source: string,
  input: { path: string; addDependency?: (path: string) => void },
) => Promise<VFile>;

export interface SolidMdxOptions {
  sourceLines?: boolean;
  development?: boolean;
  previewPublicDir?: string;
}

/** Keep JSX for Solid and generate the same metadata for files and previews. */
export function createSolidMdxOptions({
  development = false,
  sourceLines = false,
  previewPublicDir,
}: SolidMdxOptions = {}): ProcessorOptions {
  return {
    outputFormat: "program",
    development,
    jsx: true,
    jsxImportSource: "@solidjs/web",
    elementAttributeNameCase: "html",
    stylePropertyNameCase: "css",
    remarkPlugins: [
      checkExports,
      remarkShow,
      remarkGfm,
      [remarkHeading, { generateToc: false }],
      previewPublicDir ? [previewImages, previewPublicDir] : remarkImage,
      remarkCodeTab,
      remarkNpm,
      remarkLLMs,
      [extractReferences, { development }],
      [
        remarkStructure,
        {
          exportAs: "structuredData",
          // keep components as tags in search records, as fumadocs' macro output does
          filterElement: (node: { name?: string | null }) =>
            /^[A-Z]/u.test(node.name ?? ""),
        },
      ],
      exportMetadata,
    ],
    rehypePlugins: [
      ...(sourceLines ? [captureFences] : []),
      [
        rehypeCode,
        {
          tokens: "jsx",
          // Shiki loads these lazily, so "mdx" alone leaves the imports, JSX and
          // frontmatter of an mdx fence plain unless the page has a fence in one
          // of them too.
          langs: MDX_EMBEDDED_LANGS,
        },
      ],
      ...(sourceLines ? [stampLines] : []),
      rehypeToc,
      rehypeHeading,
    ],
    recmaPlugins: previewPublicDir
      ? [solidMdxTags, [previewMedia, previewPublicDir]]
      : [solidMdxTags],
  };
}

export type { Frontmatter } from "./metadata";

/** Reuse parsers across documents while keeping each file's metadata separate. */
export function createSolidMdxProcessor(
  options?: SolidMdxOptions,
): ProcessDocument {
  const shared = createSolidMdxOptions(options);
  const processors = new Map<Format, MdxProcessor>();
  function getProcessor(format: Format): MdxProcessor {
    let processor = processors.get(format);
    if (!processor) {
      processor = createProcessor({
        ...shared,
        format,
        remarkPlugins: [
          [remarkInclude, { getProcessor }],
          ...(shared.remarkPlugins ?? []),
        ],
      });
      processors.set(format, processor);
    }
    return processor;
  }

  return async (source, input) => {
    const path = resolve(input.path);
    try {
      const { value, frontmatter } = parseDocument(source);
      const file = new VFile({
        path,
        value,
        data: {
          frontmatter,
          unstable_runtimeOutputs: false,
          ...(input.addDependency && {
            _compiler: { addDependency: input.addDependency },
          }),
        },
      });
      return await getProcessor(path.endsWith(".md") ? "md" : "mdx").process(
        file,
      );
    } catch (error) {
      throw new Error(`${path}: ${String(error)}`, { cause: error });
    }
  };
}
