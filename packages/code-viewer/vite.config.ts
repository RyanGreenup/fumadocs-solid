/// <reference types="vitest/config" />
import solid from "@solidjs/vite-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [solid()],
  // A pre-bundled core is a second copy, and the ui-sdk components throw on it.
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
  test: {
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium" }],
    },
  },
});
