import { base } from "@ryangreenup/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [base],
  overrides: [
    {
      // `require-hook` exists to keep setup out of a test file's top level. In
      // library sources the same shape is ordinary module initialisation.
      files: ["src/**"],
      rules: {
        "vitest/require-hook": "off",
      },
    },
  ],
});
