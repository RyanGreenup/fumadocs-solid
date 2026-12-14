import type { Program } from "estree-jsx";
import type { Root } from "mdast";
import type { VFile } from "vfile";

import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/solid-start/plugin/vite";
import { visit as visitJs } from "estree-util-visit";
import { remarkLLMs } from "fumadocs-core/mdx-plugins/remark-llms";
import { fumadocsMdx } from "fumadocs-mdx/vite";
import { nitro } from "nitro/vite";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { visit } from "unist-util-visit";
import { defineConfig, type Plugin } from "vite";

/**
 * Removes Nitro's "wasm" and "unwasm" resolve conditions from its service
 * environments (such as TanStack Start's "ssr").
 *
 * Nitro passes these conditions to service environments but runs its unwasm
 * transform only in the "nitro" environment. Packages that map an export to a
 * raw .wasm file under "unwasm" (shiki/wasm to onig.wasm) then fail to build
 * in the service. Without the conditions those packages resolve to their
 * default JS export.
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

const DATABASE_DIRECTIVE = /^\s*--\s*database:\s*(?<path>\S+)\s*$/mu;

/**
 * Runs SQLite queries at build time.
 *
 * Importing a `.sql` file gives the rows of its query as an array of plain
 * objects. The file names its database in a comment, relative to itself:
 *
 * ```sql
 * -- database: ./chinook.sqlite
 * SELECT name, composer FROM tracks LIMIT 100;
 * ```
 *
 * The database is opened read-only, and the page reloads when the query or
 * the database changes. Nothing of SQLite reaches the browser: the rows are
 * inlined in the page's bundle like a JSON import.
 */
function sqlite(): Plugin {
  return {
    name: "local:sqlite",
    load(id) {
      const [path] = id.split("?", 1);
      if (path === undefined || !path.endsWith(".sql")) return null;

      const sql = readFileSync(path, "utf8");
      const database = DATABASE_DIRECTIVE.exec(sql)?.groups?.path;
      if (database === undefined) {
        this.error(
          `${path}: name the database in a "-- database: ./file.sqlite" comment`,
        );
      }
      const databasePath = resolve(dirname(path), database);
      this.addWatchFile(databasePath);

      const db = new DatabaseSync(databasePath, { readOnly: true });
      try {
        // Rows come back with a null prototype; spread them into plain objects
        const rows = db
          .prepare(sql)
          .all()
          .map((row) => ({ ...row }));
        return {
          code: `export default ${JSON.stringify(rows)};`,
          map: null,
        };
      } catch (error) {
        this.error(
          `${path}: ${error instanceof Error ? error.message : String(error)}`,
        );
      } finally {
        db.close();
      }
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
    sqlite(),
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
