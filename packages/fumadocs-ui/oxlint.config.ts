import { solid } from "@ryangreenup/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [solid],
  settings: solid.settings,
  overrides: [
    {
      // Public entry points whose default export is the Fumadocs API. Solid's
      // `lazy` and Tailwind's `@plugin` also resolve the default export.
      files: [
        "src/components/dialog/search-{algolia,default,orama,static}.tsx",
        "src/mdx.tsx",
        "src/tailwind/typography.ts",
      ],
      rules: {
        "import/no-default-export": "off",
      },
    },
    {
      // These modules implement the deprecated Fumadocs options, so they must
      // read them for as long as callers can still pass them.
      files: [
        "src/components/dialog/search-default.tsx",
        "src/layouts/docs/{client,index}.tsx",
        "src/layouts/flux/layout-state.ts",
        "src/layouts/{home,notebook}/index.tsx",
        "src/layouts/shared/{client,default-slots}.tsx",
        "src/layouts/{docs,flux,notebook}/page/index.tsx",
        "src/layouts/{docs,notebook}/slots/header.tsx",
      ],
      rules: {
        "typescript/no-deprecated": "off",
      },
    },
  ],
});
