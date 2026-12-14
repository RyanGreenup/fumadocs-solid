import { defineConfig } from "tsdown";

export default defineConfig({
  dts: { generator: "tsgo" },
  entry: {
    core: "./src/core.ts",
    runtime: "./src/runtime.ts",
    "runtime/compile": "./src/runtime/compile.ts",
    vite: "./src/vite.ts",
  },
  exports: true,
});
