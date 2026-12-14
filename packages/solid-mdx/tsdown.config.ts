import { transformAsync } from "@solidjs/compiler";
import { defineConfig } from "tsdown";

export default defineConfig({
  dts: { generator: "tsgo" },
  entry: {
    core: "./src/core.ts",
    render: "./src/render.ts",
    "render/client": "./src/render/client.tsx",
    runtime: "./src/runtime.ts",
    "runtime/compile": "./src/runtime/compile.ts",
    vite: "./src/vite.ts",
  },
  plugins: [
    {
      name: "solid",
      transform: {
        filter: { id: /\.tsx$/u },
        async handler(code, id) {
          const result = await transformAsync(code, {
            filename: id,
            generate: "dom",
            moduleName: "@solidjs/web",
            hydratable: false,
            sourceMap: true,
            dev: false,
          });
          return { code: result.code, map: result.map };
        },
      },
    },
  ],
  exports: true,
});
