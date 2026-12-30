import { solid, vite } from "@ryangreenup/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [solid, vite],
  settings: solid.settings,
  overrides: [
    {
      // Ported with the flame chart from the package it was written in. Its
      // callers pass possibly-undefined values straight through, so
      // `exactOptionalPropertyTypes` needs the explicit `| undefined` that
      // no-redundant-optional objects to.
      files: ["src/flame-chart/**"],
      rules: {
        "sonarjs/no-redundant-optional": "off",
      },
    },
  ],
});
