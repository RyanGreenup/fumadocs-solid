import { solid } from "@ryangreenup/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [solid],
  settings: solid.settings,
  overrides: [
    {
      // Only this entry executes trusted CommonJS against the host namespaces.
      files: ["src/runtime.ts"],
      rules: {
        "import/no-namespace": "off",
        "no-new-func": "off",
        "sonarjs/code-eval": "off",
        "typescript/no-implied-eval": "off",
        "typescript/no-unsafe-call": "off",
      },
    },
  ],
});
