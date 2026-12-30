import type { Plugin } from "vite";

import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/solid-start/plugin/vite";
import { nitro } from "nitro/vite";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { solidMdx } from "solid-mdx/vite";
import { defineConfig } from "vite";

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
      if (name === "nitro" || config.consumer !== "server") {
        return;
      }
      const { resolve: resolution } = config;
      if (resolution?.conditions) {
        resolution.conditions = resolution.conditions.filter(
          (condition) => !dropped.has(condition),
        );
      }
    },
  };
}

const DATABASE_DIRECTIVE =
  /^[ \t]*--[ \t]*database:[ \t]*(?<path>\S+)[ \t]*$/mu;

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
    load: {
      filter: { id: /\.sql(?:\?|$)/u },
      async handler(id) {
        const [path] = id.split("?", 1);
        const sql = await readFile(path, "utf8");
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
          const rows = db.prepare(sql).all();
          return {
            code: `export default ${JSON.stringify(rows)};`,
            map: { mappings: "" },
          };
        } catch (error) {
          return this.error(
            `${path}: ${error instanceof Error ? error.message : String(error)}`,
          );
        } finally {
          db.close();
        }
      },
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
      return source in stubs && importer?.includes("/fumadocs-core/") === true
        ? prefix + source
        : undefined;
    },
    load(id) {
      return id.startsWith(prefix) ? stubs[id.slice(prefix.length)] : undefined;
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
      "@ryangreenup/echarts > echarts/charts",
      "@ryangreenup/echarts > echarts/components",
      "@ryangreenup/echarts > echarts/core",
      "@ryangreenup/echarts > echarts/renderers",
      "@ryangreenup/asciinema > asciinema-player",
      "@ryangreenup/datatable > @tanstack/table-core",
      "@ryangreenup/datatable > @tanstack/virtual-core",
      "@ryangreenup/datatable > fuse.js",
      "@ryangreenup/datatable > fuzzysort",
      "d3-force",
      "force-graph",
    ],
  },
  server: {
    port: 3000,
  },
  ssr: {
    noExternal: [
      "fumadocs-ui",
      // Depending on @solidjs/diagnostics makes the Solid plugin externalize
      // this, but pnpm does not link it here, so every dev page would fail.
      "@solidjs/signals",
    ],
  },
  plugins: [
    solidMdx(),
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
    fumadocsCoreReactStub(),
  ],
  resolve: {
    tsconfigPaths: true,
    alias: {
      tslib: "tslib/tslib.es6.js",
    },
  },
});
