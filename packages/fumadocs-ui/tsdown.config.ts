import type { UserConfig } from "tsdown";

import { transformAsync } from "@solidjs/compiler";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { defineConfig } from "tsdown";

const shared: UserConfig = {
  format: "esm",
  target: "es2023",
  platform: "neutral",
  entry: [
    "./src/*.{ts,tsx}",
    "./src/{components,contexts,provider,tailwind,og}/**/*.{ts,tsx}",
    "./src/layouts/*/index.tsx",
    "./src/layouts/*/page/index.tsx",
    "./src/layouts/**/slots/*",
    "./src/layouts/home/{navbar,not-found}.tsx",
    "./src/utils/use-*.{ts,tsx}",
    "!./src/**/*.test.{ts,tsx}",
    // Parts of a module that its own entry point re-exports.
    "!./src/components/{dialog/search,sidebar/base,sidebar/page-tree}/**",
    "!./src/components/{dialog/section-url,sidebar/tabs/option,toc/track}.{ts,tsx}",
    "!./src/components/ui/{copy-link-button,copy-text-button,image-viewer}.tsx",
  ],
  fixedExtension: false,
  unbundle: true,
};

/**
 * Writes the class names that each layout uses, for sites that run their own
 * Tailwind.
 */
async function compileInline(): Promise<void> {
  await mkdir("css/generated", { recursive: true });
  const scanner = new Scanner({
    sources: [
      {
        base: path.resolve("src"),
        pattern: "components/**/*.{ts,tsx}",
        negated: false,
      },
      {
        base: path.resolve("src"),
        pattern: "components/**/*.test.{ts,tsx}",
        negated: true,
      },
      {
        base: path.resolve("src"),
        pattern: "layouts/shared/**/*.{ts,tsx}",
        negated: false,
      },
      {
        base: path.resolve("src"),
        pattern: "*.{ts,tsx}",
        negated: false,
      },
    ],
  });

  const commonNames = scanner.scan();
  await writeFile("css/generated/shared.css", namesToFile(commonNames));

  const layouts = ["flux", "notebook", "home", "docs", "glass", "spacious"];
  const commonNameSet = new Set(commonNames);

  await Promise.all(
    layouts.map(async (layout) => {
      const layoutScanner = new Scanner({
        sources: [
          {
            base: path.resolve("src"),
            pattern: `layouts/${layout}/**/*.{ts,tsx}`,
            negated: false,
          },
        ],
      });
      const names = layoutScanner
        .scan()
        .filter((name) => !commonNameSet.has(name));
      await writeFile(`css/generated/${layout}.css`, namesToFile(names));
    }),
  );
}

function namesToFile(names: string[]): string {
  return `@source inline(${JSON.stringify(names.join(" "))});`;
}

export { compileInline };
export default defineConfig([
  {
    ...shared,
    plugins: [
      {
        name: "solid",
        transform: {
          filter: { id: /\.tsx$/u },
          async handler(code, id) {
            const result = await transformAsync(code, {
              filename: id,
              generate: "dom",
              hydratable: false,
              dev: false,
            });
            return result.code;
          },
        },
      },
      {
        name: "fumadocs-styles",
        async writeBundle() {
          this.addWatchFile("css/style.css");
          await compileInline();
          this.info("generated CSS files");
          const css = await compile(await readFile("css/style.css", "utf8"), {
            base: path.resolve("css"),
            onDependency: (file) => {
              this.addWatchFile(file);
            },
          });
          await writeFile("dist/style.css", css.build([]));
        },
      },
    ],
    deps: { dts: { neverBundle: ["hast"] } },
    dts: { sourcemap: false },
    exports: {
      exclude: ["tailwind/typography"],
      customExports(entries) {
        for (const [name, entry] of Object.entries(entries)) {
          if (typeof entry === "string" && entry.endsWith(".js")) {
            entries[name] = {
              types: entry.replace(/\.js$/u, ".d.ts"),
              solid: `${entry}x`,
              import: entry,
            };
          }
        }
        entries["./style.css"] = "./dist/style.css";
        entries["./css/*"] = "./css/*";
        return entries;
      },
    },
  },
  {
    ...shared,
    inputOptions: { transform: { jsx: "preserve" } },
    dts: false,
    outExtensions: () => ({ js: ".jsx" }),
  },
]);
