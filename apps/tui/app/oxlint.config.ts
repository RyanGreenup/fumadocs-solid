import { solidV1 } from "@ryangreenup/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [solidV1],
  ignorePatterns: ["dist/**", "coverage/**"],
});
