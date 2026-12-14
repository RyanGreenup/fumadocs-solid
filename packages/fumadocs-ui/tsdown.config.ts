import { Scanner } from "@tailwindcss/oxide";
import { compile, typegen } from "fuma-translate";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { x } from "tinyexec";
import { defineConfig } from "tsdown";

export default defineConfig({
  format: "esm",
  target: "es2023",
  platform: "browser",
  // rolldown inlines it on browser platform, leave it to the app's bundler
  define: {
    "process.env.NODE_ENV": "process.env.NODE_ENV",
  },
  entry: [
    "./src/*.{ts,tsx}",
    "./src/{components,contexts,provider,tailwind,og}/**/*.{ts,tsx}",
    "./src/layouts/*/index.tsx",
    "./src/layouts/*/page/index.tsx",
    "./src/layouts/**/slots/*",
    "./src/layouts/home/{navbar,not-found}.tsx",
    "./src/utils/use-*.{ts,tsx}",
  ],
  fixedExtension: false,
  unbundle: true,
  ignoreWatch: ["src/.translations/**"],
  dts: {
    sourcemap: false,
  },
  css: {
    inject: true,
  },
  plugins: [
    {
      name: "generate-translations",
      buildStart: { order: "pre", handler: compileTranslations },
    },
  ],
  async onSuccess() {
    await compileInline();
    await x("tailwindcss", ["-i", "css/style.css", "-o", "./dist/style.css"], {
      nodeOptions: { stdio: "inherit" },
    });
  },
  exports: {
    exclude: ["mdx.server", "tailwind/typography"],
    customExports: {
      "./style.css": "./dist/style.css",
      "./css/*": "./css/*",
      "./mdx": {
        types: "./dist/mdx.d.ts",
        node: "./dist/mdx.server.js",
        import: "./dist/mdx.js",
      },
    },
  },
});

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

/** writes the typed keys and the key list of `useTranslations` to `src/.translations` */
async function compileTranslations() {
  const output = await compile({ input: ["src/**/*.ts", "src/**/*.tsx"] });
  output.translationKeys.push("displayName");
  await mkdir("src/.translations", { recursive: true });
  await writeFile("src/.translations/index.ts", typegen(output), "utf8");
  await writeFile(
    "src/.translations/keys.json",
    `${JSON.stringify(output.translationKeys, null, 2)}\n`,
    "utf8",
  );
}
