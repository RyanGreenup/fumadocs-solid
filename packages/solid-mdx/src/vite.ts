import type { VFile } from "vfile";
import type { EnvironmentModuleNode, Plugin } from "vite";

import { resolve } from "node:path";

import { createSolidMdxProcessor } from "./core";

function documentPath(id: string): string | false {
  if (id.startsWith("\0")) {
    return false;
  }
  const query = id.indexOf("?");
  if (query === -1) {
    return id;
  }
  const params = new URLSearchParams(id.slice(query + 1));
  return !params.has("raw") && !params.has("url") && id.slice(0, query);
}

function signatureOf(mod: EnvironmentModuleNode): unknown {
  return mod.info?.meta["solidMdx"];
}

/** Changes when loader data or the TOC does, not when only the body does. */
function loaderSignature({ data }: VFile): string {
  return JSON.stringify([
    data.frontmatter,
    data.structuredData?.headings,
    data["headingDepths"],
  ]);
}

function affectedDocuments(
  modules: EnvironmentModuleNode[],
): Set<EnvironmentModuleNode> {
  const affected = new Set<EnvironmentModuleNode>();
  for (const mod of modules) {
    if (typeof signatureOf(mod) === "string") {
      affected.add(mod);
    }
    // Includes are watch files in the graph, not JS imports in the output.
    for (const importer of mod.importers) {
      if (typeof signatureOf(importer) === "string") {
        affected.add(importer);
      }
    }
  }
  return affected;
}

/** Compile documents to JSX before Vite runs the Solid plugin. */
export function solidMdx({
  preview = false,
}: { preview?: boolean } = {}): Plugin {
  let dev = createSolidMdxProcessor({ development: true });
  let build = createSolidMdxProcessor();
  return {
    name: "solid-mdx",
    configResolved({ root }) {
      if (!preview) {
        return;
      }
      const options = {
        sourceLines: true,
        previewPublicDir: resolve(root, "public"),
      };
      dev = createSolidMdxProcessor({ ...options, development: true });
      build = createSolidMdxProcessor(options);
    },
    async hotUpdate({ modules, timestamp, type }) {
      const documents = affectedDocuments(modules);
      if (documents.size === 0 || type !== "update") {
        return modules;
      }
      const { environment } = this;
      const seen = new Set<EnvironmentModuleNode>();
      for (const mod of documents) {
        environment.moduleGraph.invalidateModule(mod, seen, timestamp, true);
      }
      // Solid refresh replaces the body, but importers retain loader data and the TOC.
      if (environment.name === "client") {
        const changes = await Promise.all(
          Array.from(documents, async (mod) => {
            const previous = signatureOf(mod);
            await environment.transformRequest(mod.url);
            return previous !== signatureOf(mod);
          }),
        );
        if (changes.includes(true)) {
          environment.hot.send({ type: "full-reload" });
          return [];
        }
      }
      return [...new Set([...documents, ...modules])];
    },
    transform: {
      order: "pre",
      filter: { id: /\.mdx?(?:\?.*)?$/u },
      async handler(source, id) {
        const path = documentPath(id);
        if (path === false) {
          return null; // oxlint-disable-line unicorn/no-null -- Rollup's skip result.
        }
        const process = this.environment.mode === "dev" ? dev : build;
        const file = await process(source, {
          path,
          addDependency: (dependency) => {
            this.addWatchFile(dependency);
          },
        });
        if (!preview && typeof file.data.frontmatter?.title !== "string") {
          this.error(
            `${path}: Published pages require a string title in frontmatter.`,
          );
        }
        const result = {
          code: String(file),
          // oxlint-disable-next-line unicorn/no-null -- Vite uses null for a missing source map.
          map: file.map ?? null,
          moduleType: "js" as const,
        };
        if (this.environment.mode !== "dev") {
          return result;
        }
        return { ...result, meta: { solidMdx: loaderSignature(file) } };
      },
    },
  };
}
