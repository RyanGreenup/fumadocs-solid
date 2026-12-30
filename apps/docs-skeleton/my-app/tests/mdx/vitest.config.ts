import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { compile } from "solid-mdx/runtime/compile";
import { solidMdx } from "solid-mdx/vite";
import { defineConfig } from "vitest/config";

interface CompiledFixtures {
  basic: string;
  markdown: string;
  imported: string;
  counter: string;
  preview: string;
  unmarked: string;
  crlf: string;
}

async function compileFixtures(): Promise<CompiledFixtures> {
  const path = fileURLToPath(new URL("components.mdx", import.meta.url));
  const source = await readFile(path, "utf8");
  return {
    basic: await compile("## Welcome\n\nTotal: {2 + 2}\n\n<Badge />"),
    markdown: await compile("Literal {2 + 2}", { path: "preview.md" }),
    imported: await compile(
      'import { label } from "./host"\n\nMessage: {label}',
    ),
    counter: await compile(`import { createSignal } from "solid-js"

export function Counter() {
  const [count, setCount] = createSignal(0)
  return <button onClick={() => setCount(n => n + 1)}>Count: {count()}</button>
}

<Counter />`),
    preview: await compile(source, { path }),
    unmarked: await compile(source, { path, sourceLines: false }),
    crlf: await compile(source.replaceAll(/\r?\n/gu, "\r\n"), { path }),
  };
}

declare module "vitest" {
  interface ProvidedContext {
    compiled: CompiledFixtures;
  }
}

export default defineConfig(async () => ({
  plugins: [solidMdx(), tailwindcss(), solid({ extensions: [".mdx", ".md"] })],
  resolve: { tsconfigPaths: true },
  optimizeDeps: {
    exclude: ["@ui-sdk/core"],
    include: ["@lucide/solid", "fumadocs-ui > class-variance-authority", "cn"],
  },
  test: {
    setupFiles: ["tests/mdx/vitest.setup.styles.ts"],
    include: [
      "tests/mdx/preview.test.tsx",
      "tests/mdx/carousel.test.tsx",
      "tests/mdx/kit.test.tsx",
      "tests/mdx/reactivity.test.tsx",
    ],
    provide: { compiled: await compileFixtures() },
    browser: {
      enabled: true,
      provider: playwright(),
      headless: true,
      instances: [{ browser: "chromium" as const }],
    },
  },
}));
