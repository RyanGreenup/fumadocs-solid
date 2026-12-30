/// <reference lib="dom" />

import type { SpawnSyncReturns } from "node:child_process";
import type { Page } from "playwright";

import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 10_000 });

const cli = resolve(import.meta.dirname, "../dist/index.mjs");
const docs = resolve(import.meta.dirname, "../../my-app/content/docs");

function run(args: string[], cwd?: string): SpawnSyncReturns<string> {
  return spawnSync(process.execPath, [cli, ...args], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    cwd,
  });
}

function render(file: string, cwd: string): string {
  const { status, stdout, stderr } = run(["render", file], cwd);

  expect(status, stderr).toBe(0);
  expect(stdout.startsWith("<!doctype html>")).toBe(true);
  expect(stdout.endsWith("</html>\n")).toBe(true);

  return stdout;
}

async function offline(
  html: string,
  check: (page: Page) => Promise<void>,
): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), "docs viewer "));
  try {
    const path = join(dir, "preview.html");
    await writeFile(path, html);
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ offline: true });
      page.setDefaultTimeout(3000);
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const url = pathToFileURL(path).href;
      page.on("request", (request) => {
        if (request.url() !== url && !request.url().startsWith("data:")) {
          errors.push(request.url());
        }
      });
      await page.goto(url);

      expect(errors).toStrictEqual([]);

      await check(page);

      expect(errors).toStrictEqual([]);
    } finally {
      await browser.close();
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

describe("cli", () => {
  it("prints the provided message", () => {
    const { stdout } = spawnSync(
      process.execPath,
      ["./dist/index.mjs", "list", "--message", "hello world"],
      { encoding: "utf8" },
    );

    expect(stdout.trim()).toBe("hello world");
  });

  it.each(["bash", "zsh", "fish", "powershell"])(
    "generates a %s completion script",
    (shell) => {
      const { stdout, stderr, status } = spawnSync(
        process.execPath,
        ["./dist/index.mjs", "complete", shell],
        { encoding: "utf8" },
      );

      expect({ status, stderr }).toStrictEqual({ status: 0, stderr: "" });
      expect(stdout).toContain("docs-skeleton-cli");
    },
  );

  it("includes list options in the completion definition", () => {
    const { stdout, stderr, status } = spawnSync(
      process.execPath,
      ["./dist/index.mjs", "complete", "fig"],
      { encoding: "utf8" },
    );

    expect({ status, stderr }).toStrictEqual({ status: 0, stderr: "" });
    expect(stdout).toContain('"name": "docs-skeleton-cli list"');
    expect(stdout).toContain('"name": "--message"');
  });

  it.each([
    ["/docs", "index.mdx"],
    ["/docs/", "index.mdx"],
    ["/docs/component-guide", "component-guide/index.mdx"],
    [
      "/docs/component-guide/commands?x=1#installation",
      "component-guide/commands.mdx",
    ],
    [
      "https://example.org/docs/component-guide/commands/",
      "component-guide/commands.mdx",
    ],
    ["/docs/component-guide/%63ommands", "component-guide/commands.mdx"],
  ])("resolves %s to its absolute source path", (route, file) => {
    const { status, stdout, stderr } = run(["resolve", route]);

    expect({ status, stderr }).toStrictEqual({ status: 0, stderr: "" });
    expect(stdout).toBe(`${join(docs, file)}\n`);
  });

  it("renders a resolved page with working package tabs offline", async () => {
    const { stdout, status, stderr } = run(
      ["resolve", "/docs/component-guide/commands"],
      tmpdir(),
    );

    expect(status, stderr).toBe(0);

    await offline(render(stdout.trimEnd(), tmpdir()), async (page) => {
      await expect(page.title()).resolves.toBe("Package commands");
      await expect(page.locator("h1").innerText()).resolves.toBe(
        "Package commands",
      );
      await expect(
        page.locator('h2 > a[href="#installation"]').innerText(),
      ).resolves.toBe("Installation");

      const command = page.locator('[role="tabpanel"]:visible pre');

      await expect(command.innerText()).resolves.toContain("npm i @mdx-js/mdx");

      await page.getByRole("tab", { name: "pnpm", exact: true }).click();

      await expect
        .poll(() => command.textContent())
        .toContain("pnpm add @mdx-js/mdx");
    });
  }, 30_000);

  it("bundles a movable draft with source marks, media, styles and live TSX", async () => {
    const dir = await mkdtemp(join(tmpdir(), "docs draft "));
    let html = "";
    try {
      await writeFile(
        join(dir, "icon.svg"),
        `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><!--${"x".repeat(5000)}--><circle cx="12" cy="12" r="10"/></svg>`,
      );
      await writeFile(
        join(dir, "counter.tsx"),
        `import { createSignal } from "solid-js";
import "./draft.css";
const markup = String.raw\`<!-- <ScRiPt> </sCrIpT>\`;
export function Counter() {
  const [count, setCount] = createSignal(0);
  return <button id="counter" data-markup={markup} onClick={() => setCount(n => n + 1)}>Count: {count()}</button>;
}`,
      );
      await writeFile(
        join(dir, "draft.css"),
        `#counter { color: rgb(21, 43, 65); background-image: url("./icon.svg"); }
         #counter::after { content: "</StYle>"; }`,
      );
      await writeFile(
        join(dir, "my draft.mdx"),
        [
          'import { Counter } from "./counter.tsx"',
          "",
          "## Draft heading",
          "",
          "A [local link](./next.mdx).",
          "",
          "![Markdown](./icon.svg)",
          "",
          '<img src="./icon.svg" alt="JSX" />',
          "",
          '<ImageZoom src="icon.svg" alt="Zoom" />',
          "",
          "```js",
          'const closing = "</script>";',
          "```",
          "",
          "<Counter />",
        ].join("\n"),
      );
      html = render("my draft.mdx", dir);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
    await offline(html, async (page) => {
      const heading = page.getByRole("heading", { name: "Draft heading" });

      await expect(heading.getAttribute("data-source-line")).resolves.toBe("3");
      await expect(heading.getAttribute("data-source-line-end")).resolves.toBe(
        "3",
      );
      await expect(
        page.getByText("local link").getAttribute("href"),
      ).resolves.toBe("./next.mdx");

      const size = await heading.evaluate((el) =>
        Number(getComputedStyle(el).fontSize.replace("px", "")),
      );

      expect(size).toBeGreaterThan(
        await page
          .locator("p")
          .first()
          .evaluate((el) =>
            Number(getComputedStyle(el).fontSize.replace("px", "")),
          ),
      );

      const code = page.locator("pre code");

      await expect(code.innerText()).resolves.toContain(
        'const closing = "</script>";',
      );

      const colors = await code
        .locator("span")
        .evaluateAll((spans) => spans.map((el) => getComputedStyle(el).color));

      expect(new Set(colors).size).toBeGreaterThan(1);

      await Promise.all(
        ["Markdown", "JSX", "Zoom"].map(async (alt) => {
          const image = page.getByAltText(alt, { exact: true });

          await expect(image.getAttribute("src")).resolves.toMatch(
            /^data:image\/svg\+xml/u,
          );
          await expect(
            image.evaluate(async (img: HTMLImageElement) => {
              await img.decode();
              return img.naturalWidth;
            }),
          ).resolves.toBe(24);
        }),
      );

      const button = page.locator("#counter");

      await expect(button.getAttribute("data-markup")).resolves.toBe(
        "<!-- <ScRiPt> </sCrIpT>",
      );
      await expect(
        button.evaluate((el) => getComputedStyle(el, "::after").content),
      ).resolves.toBe('"</StYle>"');
      await expect(
        button.evaluate((el) => getComputedStyle(el).color),
      ).resolves.toBe("rgb(21, 43, 65)");
      await expect(
        button.evaluate((el) => getComputedStyle(el).backgroundImage),
      ).resolves.toContain("data:image/svg+xml");
      await expect(button.innerText()).resolves.toBe("Count: 0");

      await button.click();

      await expect.poll(() => button.textContent()).toBe("Count: 1");
    });
  }, 30_000);

  it("keeps expressions literal in untitled Markdown", async () => {
    const dir = await mkdtemp(join(tmpdir(), "docs markdown "));
    try {
      await writeFile(join(dir, "plain.md"), "Literal {2 + 2}");
      await offline(render("plain.md", dir), async (page) => {
        await expect(page.locator("p").innerText()).resolves.toBe(
          "Literal {2 + 2}",
        );
      });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }, 30_000);

  it.each([
    ["render"],
    ["resolve"],
    ["render", ""],
    ["resolve", ""],
    ["render", "x.mdx", "extra"],
    ["resolve", "/docs", "extra"],
    ["resolve", "/"],
    ["resolve", "/docs/no-such-page"],
    ["resolve", "/docs/%zz"],
    ["resolve", "/docs%2fcomponent-guide"],
    ["resolve", "/docs/%5ccomponent-guide"],
    ["resolve", "/docs/../docs/component-guide"],
    ["resolve", "https://example.org/docs/%2e%2e/docs/component-guide"],
    ["resolve", "docs/component-guide"],
    ["resolve", "ftp://example.org/docs/component-guide"],
  ])("rejects invalid arguments %s %s %s without stdout", (...args) => {
    const { status, stdout, stderr } = run(args);

    expect(status).toBe(1);
    expect(stdout).toBe("");
    expect(stderr).toMatch(
      /Usage:|Missing required|No docs page|URI malformed|Invalid docs path/u,
    );
  });

  it("reports file and build failures without partial HTML", async () => {
    const dir = await mkdtemp(join(tmpdir(), "docs errors "));
    try {
      await mkdir(join(dir, "folder.md"));
      await writeFile(join(dir, "wrong.txt"), "text");
      await writeFile(join(dir, "broken.mdx"), "Unfinished {2 +");
      await writeFile(join(dir, "image.mdx"), "![Missing](./absent.svg)");
      await writeFile(
        join(dir, "media.mdx"),
        '<video poster="./absent.svg" />',
      );
      await writeFile(join(dir, "styles.mdx"), 'import "./missing.css"');
      await writeFile(
        join(dir, "missing.css"),
        '.test { background: url("./absent.png"); }',
      );
      await writeFile(
        join(dir, "module.mdx"),
        'import Missing from "./absent.tsx"\n\n<Missing />',
      );
      for (const [file, cause] of [
        ["missing.md", /ENOENT/u],
        ["folder.md", /regular file/u],
        ["wrong.txt", /\.mdx/u],
        ["broken.mdx", /expression|unexpected|end of file/iu],
        ["image.mdx", /absent\.svg/u],
        ["media.mdx", /absent\.svg/u],
        ["styles.mdx", /absent\.png/u],
        ["module.mdx", /absent\.tsx/u],
      ] as const) {
        const { status, stdout, stderr } = run(["render", file], dir);

        expect(status, file).toBe(1);
        expect(stdout).toBe("");
        expect(stderr).toContain(file);
        expect(stderr).toMatch(cause);
      }
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }, 30_000);
});
