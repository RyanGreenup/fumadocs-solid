import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { fumadocsMdx } from "fumadocs-mdx/vite";
import { nitro } from "nitro/vite";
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

export default defineConfig({
  server: {
    port: 3000,
  },
  plugins: [
    fumadocsMdx(),
    tailwindcss(),
    tanstackStart({
      prerender: {
        enabled: true,
      },
    }),
    react(),
    // please see https://tanstack.com/start/latest/docs/framework/react/guide/hosting#nitro for guides on hosting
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
