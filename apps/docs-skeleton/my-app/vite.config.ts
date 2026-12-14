import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/solid-start/plugin/vite";
import type { Program } from "estree-jsx";
import { visit as visitJs } from "estree-util-visit";
import { remarkLLMs } from "fumadocs-core/mdx-plugins/remark-llms";
import type { Root } from "mdast";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";
import { fumadocsMdx } from "fumadocs-mdx/vite";
import { nitro } from "nitro/vite";
import { defineConfig, type Plugin } from "vite";

/**
 * Remove Nitro's "wasm" and "unwasm" resolve conditions from service
 * environments such as TanStack Start's "ssr".
 *
 * Nitro passes these conditions to service environments but runs its unwasm
 * transform only in the "nitro" environment. Packages that map an export to a
 * raw .wasm file under "unwasm" (shiki/wasm to onig.wasm) fail to build in
 * the service. Without these conditions, those packages resolve to their default
 * JS export.
 *
 * Remove once https://github.com/nitrojs/nitro/issues/5150 is fixed.
 */
function nitroServiceWasmConditions(): Plugin {
  const dropped = new Set(["wasm", "unwasm"]);
  return {
    name: "local:nitro-service-wasm-conditions",
    enforce: "post",
    configEnvironment(name, config) {
      if (name === "nitro" || config.consumer !== "server") return;
      const conditions = config.resolve?.conditions;
      if (!conditions) return;
      config.resolve!.conditions = conditions.filter((c) => !dropped.has(c));
    },
  };
}

/**
 * Replace fumadocs-core's React imports with stubs to exclude React from the
 * server bundle.
 *
 * The `loader` from "fumadocs-core/source" shares a chunk that imports `cache`
 * from "react". It also lazily imports "react-dom/server.edge" inside
 * `serializePageTree`, which this Solid app never calls.
 *
 * Only imports from fumadocs-core use the stubs. Imports from app code or other
 * dependencies resolve to the real package.
 *
 * If a fumadocs-core upgrade imports a name absent from the stub, the build
 * reports a missing-export error naming this module. Add the export below, or
 * delete this plugin and accept React in the server bundle.
 *
 * Remove once fumadocs-core keeps React out of its `loader` chunk.
 */
function fumadocsCoreReactStub(): Plugin {
  const prefix = "\0fumadocs-core-react-stub:";
  const stubs: Record<string, string> = {
    // Outside React Server Components, React's own `cache` returns the
    // function unchanged, so the identity function matches it.
    react: "export const cache = (fn) => fn;",
    "react-dom/server.edge": `
      const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" };
      export function renderToString(node) {
        if (typeof node === "string" || typeof node === "number")
          return String(node).replace(/[&<>"']/g, (c) => entities[c]);
        throw new Error(
          "fumadocs-core rendered a React node, but React is stubbed out by " +
            "fumadocsCoreReactStub in vite.config.ts. Remove that plugin to use React.",
        );
      }
    `,
  };
  return {
    name: "local:fumadocs-core-react-stub",
    enforce: "pre",
    resolveId(source, importer) {
      if (!(source in stubs) || !importer?.includes("/fumadocs-core/")) return;
      return prefix + source;
    },
    load(id) {
      if (id.startsWith(prefix)) return stubs[id.slice(prefix.length)];
    },
  };
}

export default defineConfig({
  optimizeDeps: {
    exclude: ["@ui-sdk/core"],
    // Vite discovers dependencies of linked JSX late enough to interrupt hydration.
    include: [
      "fumadocs-ui > class-variance-authority",
      "fumadocs-core/page-tree",
      "fumadocs-ui > hast-util-from-dom",
      "fumadocs-ui > micromark",
      "fumadocs-ui > micromark-extension-gfm-table",
      "fumadocs-ui > property-information",
      "fumadocs-ui > scroll-into-view-if-needed",
    ],
  },
  server: {
    port: 3000,
  },
  ssr: { noExternal: ["fumadocs-ui"] },
  plugins: [
    fumadocsMdx({
      macro: false,
      updateViteConfig: false,
      globalOptions: {
        mdxOptions: {
          jsx: true,
          jsxImportSource: "@solidjs/web",
          elementAttributeNameCase: "html",
          stylePropertyNameCase: "css",
          rehypeCodeOptions: { tokens: "jsx" },
          // keep components as tags in search records, as fumadocs' macro output does
          remarkStructureOptions: {
            filterElement: (node) => /^[A-Z]/.test(node.name ?? ""),
          },
          recmaPlugins: [solidMdxTags],
          remarkPlugins: [
            remarkLLMs,
            () => (tree: Root, file: VFile) => {
              const refs: { href: string }[] = [];
              visit(tree, "link", (node) => {
                refs.push({ href: node.url });
              });
              file.data.extractedReferences = refs;
            },
          ],
          valueToExport: ["extractedReferences"],
        },
      },
    }),
    tailwindcss(),
    tanstackStart({
      prerender: {
        enabled: true,
      },
    }),
    solid({ ssr: true, extensions: [".mdx", ".md"] }),
    nitro({
      preset: "vercel",
    }),
    nitroServiceWasmConditions(),
    fumadocsCoreReactStub(),
  ],
  resolve: {
    tsconfigPaths: true,
    alias: {
      tslib: "tslib/tslib.es6.js",
    },
  },
});

// MDX emits `p: "p"` in its default component map. Solid calls each component
// as a function, so compile these defaults as `p: props => <p {...props} />`.
function solidMdxTags() {
  return (tree: Program) => {
    visitJs(tree, (node) => {
      if (
        node.type !== "VariableDeclarator" ||
        node.id.type !== "Identifier" ||
        node.id.name !== "_components" ||
        node.init?.type !== "ObjectExpression"
      )
        return;
      for (const prop of node.init.properties) {
        if (
          prop.type !== "Property" ||
          prop.value.type !== "Literal" ||
          typeof prop.value.value !== "string"
        )
          continue;
        const props = { type: "Identifier", name: "props" } as const;
        prop.value = {
          type: "ArrowFunctionExpression",
          params: [props],
          expression: true,
          body: {
            type: "JSXElement",
            children: [],
            closingElement: null,
            openingElement: {
              type: "JSXOpeningElement",
              selfClosing: true,
              name: { type: "JSXIdentifier", name: prop.value.value },
              attributes: [{ type: "JSXSpreadAttribute", argument: props }],
            },
          },
        };
      }
    });
  };
}
