import { defineConfig } from "tsdown";

export default defineConfig([
  {
    entry: ["src/index.ts", "src/solid.ts", "src/view.ts"],
    platform: "neutral",
  },
  {
    // The script of a page with server-rendered diagrams: one file with the
    // view and the layout engine in it, for a host to serve as it is.
    clean: false,
    dts: false,
    entry: { client: "src/client.ts" },
    minify: true,
    deps: { alwaysBundle: [/.*/u] },
    outDir: "dist/client",
    outputOptions: { inlineDynamicImports: true },
    platform: "browser",
  },
]);
