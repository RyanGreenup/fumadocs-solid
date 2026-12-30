import { solid, tanstackRouter, vite } from "@ryangreenup/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [solid, vite, tanstackRouter],
  settings: solid.settings,
  ignorePatterns: [
    ".nitro/**",
    ".output/**",
    ".vercel/**",
    "dist/**",
    "src/routeTree.gen.ts",
  ],
});
