import { solid } from "@ryangreenup/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [solid],
  settings: solid.settings,
  rules: {
    // `isolatedDeclarations` requires a type on an exported template string
    // (TS9010), which this rule would then remove.
    "typescript/no-inferrable-types": "off",
  },
});
