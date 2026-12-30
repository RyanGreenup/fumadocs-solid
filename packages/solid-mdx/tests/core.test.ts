import type { VFile } from "vfile";

import { transformAsync } from "@solidjs/compiler";
import { renderToString } from "@solidjs/web";
import { transform } from "esbuild";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "vite";
import { describe, expect, it, vi } from "vitest";

import type { SolidMdxModule } from "../src/runtime";

import { createSolidMdxProcessor } from "../src/core";
import { evaluate } from "../src/runtime";
import { solidMdx } from "../src/vite";

vi.setConfig({ testTimeout: 5000 });

async function renderFile(
  file: VFile,
): Promise<{ page: SolidMdxModule; html: string }> {
  const ssr = await transformAsync(String(file), {
    filename: `${file.path}.jsx`,
    generate: "ssr",
    hydratable: false,
  });
  const { code } = await transform(ssr.code, { format: "cjs" });
  const page = evaluate(code);
  const html = renderToString(() => page.default({}), { noScripts: true });
  return { page, html };
}

describe("solidMdx", () => {
  it("requires a title when Vite builds a published document", async ({
    onTestFinished,
  }) => {
    const root = await mkdtemp(join(tmpdir(), "solid-mdx-published-"));
    onTestFinished(() => rm(root, { recursive: true, force: true }));
    const input = join(root, "untitled.mdx");
    await writeFile(input, "## Draft");

    await expect(
      build({
        root,
        configFile: false,
        logLevel: "silent",
        plugins: [solidMdx()],
        build: { write: false, rolldownOptions: { input } },
      }),
    ).rejects.toThrow("Published pages require a string title");
  });
});

describe("createSolidMdxProcessor", () => {
  it("preserves protocol-relative Markdown images in previews", async () => {
    const process = createSolidMdxProcessor({
      previewPublicDir: resolve("public"),
    });
    const file = await process("![Remote](//example.org/a.png)", {
      path: "preview.mdx",
    });

    const { html } = await renderFile(file);

    expect(html).toContain('src="//example.org/a.png"');
    expect(html).toContain('alt="Remote"');
  });

  it("keeps braces literal in Markdown and evaluates authored exports in MDX", async () => {
    const process = createSolidMdxProcessor();
    const markdown = await renderFile(
      await process("{n + 1}", { path: "example.md" }),
    );

    expect(markdown.html).toContain("{n + 1}");

    const mdx = await renderFile(
      await process("export const n = 3\n\n{n + 1}", { path: "example.mdx" }),
    );

    expect(mdx.page["n"]).toBe(3);
    expect(mdx.html.replaceAll(/<[^<>]*>/gu, "").trim()).toBe("4");
    expect(mdx.page.frontmatter).toStrictEqual({});
    expect(mdx.page.extractedReferences).toStrictEqual([]);
  });

  it("resolves nested includes from each parent and tracks both files", async ({
    onTestFinished,
  }) => {
    const dir = await mkdtemp(join(tmpdir(), "solid-mdx-"));
    onTestFinished(() => rm(dir, { recursive: true, force: true }));
    const parts = join(dir, "parts");
    const section = join(parts, "section.mdx");
    const details = join(parts, "details.md");
    await mkdir(parts);
    await writeFile(section, "<include>./details.md</include>");
    await writeFile(details, "Literal {value} and [details](/details)");

    const dependencies = new Set<string>();
    const process = createSolidMdxProcessor();
    const file = await process(
      "---\ntitle: Guide\ntags: [intro]\n---\n\n<include>./parts/section.mdx</include>",
      {
        path: join(dir, "guide.mdx"),
        addDependency: (path) => {
          dependencies.add(path);
        },
      },
    );
    const { page, html } = await renderFile(file);

    expect(dependencies).toStrictEqual(new Set([section, details]));
    expect(html).toContain("Literal {value}");
    expect(page.frontmatter).toStrictEqual({ title: "Guide", tags: ["intro"] });
    expect(page.extractedReferences).toStrictEqual([{ href: "/details" }]);
  });

  it.each([
    {
      problem: "a missing include",
      source: "<include>./missing-child.mdx</include>",
      cause: /missing-child\.mdx/u,
    },
    {
      problem: "malformed YAML",
      source: "---\ntitle: [unfinished\n---\n",
      cause: /flow sequence|yaml/iu,
    },
    {
      problem: "a numeric title",
      source: "---\ntitle: 42\n---\n",
      cause: /title/u,
    },
    {
      problem: "a boolean description",
      source: "---\ndescription: false\n---\n",
      cause: /description/u,
    },
    {
      problem: "an unfinished MDX expression",
      source: "Value: {1 + 2",
      cause: /unexpected|expression|closing/iu,
    },
  ])(
    "reports the document path and cause for $problem",
    async ({ source, cause }) => {
      const process = createSolidMdxProcessor();
      const path = resolve("invalid.mdx");
      const result = process(source, { path });

      await expect(result).rejects.toThrow(path);
      await expect(result).rejects.toThrow(cause);
    },
  );

  it.each([
    "frontmatter",
    "extractedReferences",
    "toc",
    "structuredData",
    "_markdown",
  ])("rejects an authored export named %s", async (name) => {
    const process = createSolidMdxProcessor();
    const path = resolve("collision.mdx");
    const result = process(`export const ${name} = null`, { path });

    await expect(result).rejects.toThrow(path);
    await expect(result).rejects.toThrow(name);
  });

  it("isolates references, slugs and highlighted ranges across concurrent and repeated edits", async () => {
    const process = createSolidMdxProcessor({ sourceLines: true });
    async function checkEdit(href: string, padding: number): Promise<void> {
      const source = [
        `${"\n".repeat(padding)}## Setup`,
        "",
        "## Setup",
        "",
        "```ts",
        "const n = 3;",
        "```",
        "",
        `[one](${href}) <a href="/jsx">JSX</a> [two](${href})`,
      ].join("\n");
      const file = await process(source, { path: "preview.mdx" });
      const { page, html } = await renderFile(file);

      expect(page.extractedReferences).toStrictEqual([{ href }, { href }]);
      expect(page.toc.map((item) => item.url)).toStrictEqual([
        "#setup",
        "#setup-1",
      ]);

      const pre = /<pre\b[^<]*/u.exec(html)?.[0];

      expect(pre).toContain(`data-source-line="${padding + 5}"`);
      expect(pre).toContain(`data-source-line-end="${padding + 7}"`);
    }

    await Promise.all([checkEdit("/first", 0), checkEdit("/second", 4)]);
    await checkEdit("/third", 1);
  });
});
