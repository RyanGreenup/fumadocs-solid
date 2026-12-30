import type { UserConfig } from "tsdown";

import { transformAsync } from "@solidjs/compiler";
import { defineConfig } from "tsdown";

const shared: UserConfig = {
  entry: ["src/index.ts"],
  platform: "neutral",
};

// Emit compiled JS for plain consumers and preserved JSX for Solid-aware
// bundlers, which pick it up through the `solid` export condition
export default defineConfig([
  {
    ...shared,
    plugins: [
      {
        name: "solid",
        transform: {
          filter: { id: /\.tsx$/u },
          async handler(code, id) {
            const result = await transformAsync(code, {
              filename: id,
              generate: "dom",
              hydratable: false,
              dev: false,
            });
            return { code: result.code, map: result.map };
          },
        },
      },
    ],
  },
  {
    ...shared,
    inputOptions: { transform: { jsx: "preserve" } },
    // The first build already emits the declarations
    dts: false,
    outExtensions: () => ({ js: ".jsx" }),
  },
]);
