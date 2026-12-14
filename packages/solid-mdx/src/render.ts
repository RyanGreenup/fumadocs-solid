import type { AliasOptions, PluginOption, Rolldown } from "vite";

import solid from "@solidjs/vite-plugin";
import { transform } from "esbuild";
import { stat } from "node:fs/promises";
import { resolve } from "node:path";
import { build, createLogger, normalizePath } from "vite";

import { solidMdx } from "./vite";

// Vite normally leaves missing CSS and new URL() assets for the server.
function rejectUnresolvedAsset(message: string): void {
  if (message.includes("will remain unchanged to be resolved at runtime")) {
    throw new Error(message.trim());
  }
}

function entryScript(chunk: Rolldown.OutputChunk, documentId: string): string {
  if (!chunk.moduleIds.includes(documentId)) {
    throw new Error(
      `Preview entry omitted ${documentId}. Import and render virtual:preview-document.`,
    );
  }
  if (chunk.imports.length > 0 || chunk.dynamicImports.length > 0) {
    const dependencies = [...chunk.imports, ...chunk.dynamicImports];
    throw new Error(
      `External preview dependencies: ${dependencies.join(", ")}`,
    );
  }
  if (!/<(?:!--|\/?script)/iu.test(chunk.code)) {
    return chunk.code;
  }

  // Keep the HTML tokenizer out of the bundle without rewriting JS tokens.
  // A DOM-created inline module retains the document URL and inline CSP policy.
  const source = JSON.stringify(chunk.code).replaceAll("<", String.raw`\u003c`);
  return `const module = document.createElement("script");
module.type = "module";
module.textContent = ${source};
document.head.append(module);`;
}

function stylesheet({ fileName, source }: Rolldown.OutputAsset): string {
  if (!fileName.endsWith(".css")) {
    throw new Error(`Unexpected preview output: ${fileName}`);
  }
  const css =
    typeof source === "string" ? source : new TextDecoder().decode(source);
  const escaped = css.replaceAll(/<\/(?=style)/giu, String.raw`<\/`);
  return `<style>${escaped}</style>`;
}

function inlineDocument(
  output: Rolldown.RolldownOutput["output"],
  documentId: string,
): string {
  const entry = output.find((item) => item.type === "chunk");
  if (entry?.isEntry !== true || entry.code === "") {
    throw new Error("Expected a nonempty preview entry");
  }
  const styles: string[] = [];
  for (const item of output) {
    if (item.type === "asset") {
      styles.push(stylesheet(item));
    } else if (item !== entry) {
      throw new Error(`Unexpected preview output: ${item.fileName}`);
    }
  }
  if (styles.length === 0) {
    throw new Error("Expected preview CSS");
  }
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Docs preview</title>
${styles.join("\n")}
</head>
<body>
<div id="preview"></div>
<script type="module">${entryScript(entry, documentId)}</script>
</body>
</html>`;
}

export interface RenderOptions {
  /** Project root for dependency resolution, tsconfig paths and public assets. */
  root: string;
  /** Browser entry relative to root. Import CSS and virtual:preview-document here. */
  entry: string;
  alias?: AliasOptions;
  plugins?: PluginOption[];
}

/** Bundle a trusted document relative to the caller's cwd. Viewing requires inline scripts. */
export async function render(
  file: string,
  options: RenderOptions,
): Promise<string> {
  const path = normalizePath(resolve(file));
  if (!/\.mdx?$/u.test(path)) {
    throw new Error(`Expected a .md or .mdx file: ${file}`);
  }
  const stats = await stat(path);
  if (!stats.isFile()) {
    throw new Error(`Not a regular file: ${file}`);
  }

  const root = resolve(options.root);
  const logger = createLogger("silent");
  logger.warn = rejectUnresolvedAsset;
  logger.warnOnce = rejectUnresolvedAsset;
  const result = await build({
    root,
    configFile: false,
    envDir: false,
    publicDir: false,
    logLevel: "silent",
    customLogger: logger,
    resolve: {
      tsconfigPaths: true,
      alias: options.alias ?? {},
      dedupe: ["solid-js", "@solidjs/web"],
    },
    plugins: [
      {
        name: "solid-mdx:preview-document",
        enforce: "pre",
        resolveId(id) {
          return id === "virtual:preview-document" ? path : undefined;
        },
      },
      solidMdx({ preview: true }),
      options.plugins ?? [],
      {
        name: "solid-mdx:preserve-tagged-templates",
        transform: {
          order: "pre",
          filter: { id: /\.(?:[jt]sx|mdx?)$/u, code: /<\/script/iu },
          async handler(code, id) {
            if (!code.includes("`")) {
              return null; // oxlint-disable-line unicorn/no-null -- Rollup's skip result.
            }
            // Solid escapes closing script tags even in tagged templates, where
            // the backslash is observable. Lower them before Solid prints JSX.
            const lowered = await transform(code, {
              sourcefile: id,
              loader: id.endsWith(".tsx") ? "tsx" : "jsx",
              jsx: "preserve",
              supported: { "template-literal": false },
            });
            return lowered.code;
          },
        },
      },
      solid({ extensions: [".mdx", ".md"] }),
    ],
    build: {
      write: false,
      cssCodeSplit: false,
      assetsInlineLimit: () => true,
      modulePreload: false,
      sourcemap: false,
      rolldownOptions: {
        input: resolve(root, options.entry),
        output: { format: "es", codeSplitting: false },
      },
    },
  });
  if (!("output" in result)) {
    throw new Error("Expected one Vite build output for the preview");
  }
  return inlineDocument(result.output, path);
}
