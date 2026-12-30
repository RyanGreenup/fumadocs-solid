import { describe, expect, it, vi } from "vitest";

import { createSolidMdxProcessor } from "../src/core";

vi.setConfig({ testTimeout: 5000 });

// Kept in its own file: loaded languages are shared per module graph, and a
// tsx fence compiled by another test would load tsx and hide the bug.
describe("embedded languages", () => {
  it("highlights the imports and JSX of an mdx fence without a tsx fence on the page", async () => {
    const process = createSolidMdxProcessor();
    const source = [
      "---",
      "title: Example",
      "---",
      "",
      "```mdx",
      'import data from "./data.json";',
      "",
      "<Chart data={data} />",
      "```",
      "",
    ].join("\n");
    const output = String(await process(source, { path: "example.mdx" }));

    // github-light's keyword color, used for `import`
    expect(output).toContain('"--shiki-light": "#d73a49"');
    expect(output.match(/"--shiki-light"/gu)?.length).toBeGreaterThan(3);
  });
});
