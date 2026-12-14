import { expect, it } from "vitest";

import { createSolidMdxProcessor } from "../src/core";

// Kept in its own file: the Shiki highlighter is shared per module graph, and a
// tsx fence compiled by another test would load tsx and hide the bug.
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
  expect(output).toContain('"--shiki-light": "#D73A49"');
  expect(output.match(/"--shiki-light"/gu)?.length).toBeGreaterThan(3);
});
