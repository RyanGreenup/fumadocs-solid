import { transformAsync } from "@solidjs/compiler";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { defineConfig, type UserConfig } from "tsdown";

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
  ],
  fixedExtension: false,
  unbundle: true,
};

export default defineConfig([
  {
    ...shared,
    plugins: [
      {
        name: "solid",
        async transform(code, id) {
          if (!id.endsWith(".tsx")) return;
          const result = await transformAsync(code, {
            filename: id,
            generate: "dom",
            hydratable: false,
            dev: false,
          });
          return result.code;
        },
      },
      {
        name: "fumadocs-styles",
        async writeBundle() {
          this.addWatchFile("css/style.css");
          await compileInline();
          const css = await compile(await readFile("css/style.css", "utf8"), {
            base: path.resolve("css"),
            onDependency: (file) => this.addWatchFile(file),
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
          if (typeof entry !== "string" || !entry.endsWith(".js")) continue;
          entries[name] = {
            types: entry.replace(/\.js$/, ".d.ts"),
            solid: `${entry}x`,
            import: entry,
          };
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

export async function compileInline() {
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

  for (const layout of layouts) {
    const scanner = new Scanner({
      sources: [
        {
          base: path.resolve("src"),
          pattern: `layouts/${layout}/**/*.{ts,tsx}`,
          negated: false,
        },
      ],
    });

    await writeFile(
      `css/generated/${layout}.css`,
      namesToFile(scanner.scan().filter((name) => !commonNameSet.has(name))),
    );
  }

  console.log("generated CSS files");
}

function namesToFile(names: string[]) {
  return `@source inline(${JSON.stringify(names.join(" "))});`;
}
