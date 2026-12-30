import { defineConfig as defineOxConfig } from "oxlint";

import type { SolidConfig } from "./solid";

import { solid } from "./solid";

export const vanillaExtractSolid: SolidConfig = defineOxConfig({
  extends: [solid],
  settings: solid.settings,
  overrides: [
    {
      files: ["src/**/*.css.ts"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            paths: [
              {
                name: "@vanilla-extract/css",
                importNames: ["style"],
                message:
                  "Component styles must use @rs/contract vars/Sprinkles or @vanilla-extract/recipes.",
              },
            ],
          },
        ],
      },
    },
  ],
});
