import tailwindcss from "@tailwindcss/vite";
// @ts-check
import { resolve } from "node:path";
import { render } from "solid-mdx/render";

/** @param {string} file */
export default function renderPage(file) {
  return render(file, {
    root: resolve(import.meta.dirname, ".."),
    entry: "cli/preview.ts",
    alias: { tslib: "tslib/tslib.es6.js" },
    plugins: [tailwindcss()],
  });
}
