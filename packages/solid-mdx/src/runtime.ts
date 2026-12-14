import type { StructuredData } from "fumadocs-core/mdx-plugins/remark-structure";
import type { TOCItemType } from "fumadocs-core/toc";

import * as web from "@solidjs/web";
import * as solid from "solid-js";

import type { Frontmatter } from "./core";

export interface SolidMdxModule {
  default: solid.Component<{
    components?: Record<string, solid.Component<never>>;
  }>;
  frontmatter: Frontmatter;
  toc: TOCItemType[];
  structuredData: StructuredData;
  _markdown: string;
  extractedReferences: { href: string }[];
  [name: string]: unknown;
}

/**
 * Executes trusted compiler output with page privileges. This is not a sandbox.
 * The page must allow dynamic evaluation. Supply relative and asset imports by specifier.
 */
export function evaluate(
  code: string,
  { modules }: { modules?: Readonly<Record<string, object>> } = {},
): SolidMdxModule {
  function require(specifier: string): object | undefined {
    if (specifier === "solid-js") {
      return solid;
    }
    if (specifier === "@solidjs/web") {
      return web;
    }
    if (modules && Object.hasOwn(modules, specifier)) {
      return modules[specifier];
    }
    throw new TypeError(`Missing MDX module: ${specifier}`);
  }

  const record: { exports: Partial<SolidMdxModule> } = { exports: {} };
  const run = new Function("module", "exports", "require", code);
  run(record, record.exports, require);
  if (typeof record.exports?.default !== "function") {
    throw new TypeError("The MDX default export must be a component function.");
  }
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- The trusted compiler defines the metadata contract.
  return record.exports as SolidMdxModule;
}
