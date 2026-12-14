import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { stat } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { solidMdx } from "solid-mdx/vite";
import { build, createLogger, normalizePath } from "vite";

const root = fileURLToPath(new URL("../", import.meta.url));
const entry = fileURLToPath(new URL("./preview.tsx", import.meta.url));

export default async function render(file) {
  const path = normalizePath(resolve(file));
  if (!/\.mdx?$/u.test(path)) throw new Error("Expected a .md or .mdx file");
  if (!(await stat(path)).isFile()) throw new Error("Not a regular file");

  const logger = createLogger("silent");
  // Vite normally leaves missing CSS and new URL() assets for the server.
  logger.warn = logger.warnOnce = (message) => {
    if (message.includes("will remain unchanged to be resolved at runtime")) {
      throw new Error(message.trim());
    }
  };
  const { output } = await build({
    root,
    configFile: false,
    envFile: false,
    publicDir: false,
    logLevel: "silent",
    customLogger: logger,
    resolve: {
      tsconfigPaths: true,
      alias: { tslib: "tslib/tslib.es6.js" },
      dedupe: ["solid-js", "@solidjs/web"],
    },
    plugins: [
      {
        name: "preview-document",
        enforce: "pre",
        resolveId(id) {
          if (id === "virtual:preview-document") return path;
        },
      },
      solidMdx({ preview: true }),
      tailwindcss(),
      solid({ extensions: [".mdx", ".md"] }),
    ],
    build: {
      write: false,
      cssCodeSplit: false,
      assetsInlineLimit: () => true,
      modulePreload: false,
      sourcemap: false,
      rolldownOptions: {
        input: entry,
        output: { format: "es", codeSplitting: false },
      },
    },
  });
  return inlineDocument(output);
}

function inlineDocument(output) {
  let script;
  const styles = [];
  for (const item of output) {
    if (item.type === "asset" && item.fileName.endsWith(".css")) {
      styles.push(
        typeof item.source === "string"
          ? item.source
          : new TextDecoder().decode(item.source),
      );
    } else if (item.type === "chunk" && item.isEntry && !script) {
      if (item.imports.length || item.dynamicImports.length) {
        const dependencies = [...item.imports, ...item.dynamicImports];
        throw new Error(
          `External preview dependencies: ${dependencies.join(", ")}`,
        );
      }
      script = item.code;
    } else {
      throw new Error(`Unexpected preview output: ${item.fileName}`);
    }
  }
  if (!script || !styles.length)
    throw new Error("Expected preview JavaScript and CSS");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Docs preview</title>
<style>${styles.join("\n").replace(/<\/(style)/giu, "<\\/$1")}</style>
</head>
<body>
<div id="preview"></div>
<script type="module">${script.replace(/<\/(script)/giu, "<\\/$1")}</script>
</body>
</html>`;
}
