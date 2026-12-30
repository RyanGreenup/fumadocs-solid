/// <reference types="vitest/config" />
import solid from "@solidjs/vite-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [solid()],
  // Vite finds these only through workspace packages, once a test has started,
  // and then reloads the page under it.
  optimizeDeps: {
    include: [
      "@ryangreenup/datatable > @tanstack/table-core",
      "@ryangreenup/datatable > @tanstack/virtual-core",
      "@ryangreenup/datatable > fuse.js",
      "@ryangreenup/echarts > echarts/charts",
      "@ryangreenup/echarts > echarts/components",
      "@ryangreenup/echarts > echarts/core",
      "@ryangreenup/echarts > echarts/renderers",
    ],
  },
  test: {
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium" }],
    },
  },
});
