import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { render } from "../src/render";

describe("render", () => {
  it("rejects a styled entry that never imports the requested document", async ({
    onTestFinished,
  }) => {
    const root = await mkdtemp(join(tmpdir(), "solid-mdx-entry-"));
    onTestFinished(() => rm(root, { recursive: true, force: true }));
    const file = join(root, "unread.mdx");
    await writeFile(file, "Unfinished {");
    await writeFile(join(root, "article.css"), "body { color: navy }");
    await writeFile(
      join(root, "entry.ts"),
      'import "./article.css"; document.title = "Unrelated page";',
    );

    await expect(render(file, { root, entry: "entry.ts" })).rejects.toThrow(
      /unread\.mdx.*virtual:preview-document/u,
    );
  }, 5000);

  it("rejects an asset that a preview would need beside the HTML file", async ({
    onTestFinished,
  }) => {
    const dir = await mkdtemp(join(tmpdir(), "solid-mdx-render-"));
    onTestFinished(() => rm(dir, { recursive: true, force: true }));
    const entry = join(dir, "entry.ts");
    const file = join(dir, "article.mdx");
    await writeFile(
      entry,
      `import { render } from "@solidjs/web";
import Body from "virtual:preview-document";
import "./article.css";
render(() => Body({}), document.body);`,
    );
    await writeFile(join(dir, "article.css"), "article { color: navy }");
    await writeFile(
      join(dir, "icon.svg"),
      '<svg xmlns="http://www.w3.org/2000/svg"/>',
    );
    await writeFile(
      file,
      'import icon from "./icon.svg?no-inline"\n\n<img src={icon} />',
    );

    await expect(
      render(file, { root: resolve(import.meta.dirname, ".."), entry }),
    ).rejects.toThrow(/Unexpected preview output: .*\.svg/u);
  }, 5000);
});
