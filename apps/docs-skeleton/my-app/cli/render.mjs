// @ts-check
import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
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
