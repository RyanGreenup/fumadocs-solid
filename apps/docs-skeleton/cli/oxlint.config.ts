import { cliCfg } from "@ryangreenup/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [cliCfg],
  overrides: [
    {
      // The e2e test blocks, synchronously is easier to read
      files: ["tests/**"],
      rules: {
        "node/no-sync": "off",
        // Vitest's `expect(value, message)` reports stderr on a bad exit code.
        "vitest/valid-expect": ["error", { maxArgs: 2 }],
      },
    },
    {
      // These rules read Playwright locators as DOM nodes, but a locator has
      // no `dataset`, and its `innerText()` skips hidden text.
      // One browser session checks a whole page, because each launch is slow.
      files: ["tests/**/*.e2e.test.ts"],
      rules: {
        "eslint/max-statements": "off",
        "unicorn/prefer-dom-node-dataset": "off",
        "unicorn/prefer-dom-node-text-content": "off",
        "vitest/max-expects": "off",
      },
    },
  ],
});
