// @ts-check
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";
import { render } from "solid-mdx/render";

/**
 * Renders a document as one HTML file.
 *
 * @param {string} file - The path of a `.md` or `.mdx` file.
 */
export const run = (file) =>
  render(file, {
    root: resolve(import.meta.dirname, ".."),
    entry: "cli/src/main.ts",
    alias: { tslib: "tslib/tslib.es6.js" },
    plugins: [tailwindcss()],
  });
