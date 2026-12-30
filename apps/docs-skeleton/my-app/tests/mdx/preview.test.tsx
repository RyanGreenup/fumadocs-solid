import type { JSX } from "@solidjs/web";
import type { SolidMdxModule } from "solid-mdx/runtime";

import { flush } from "solid-js";
import { evaluate } from "solid-mdx/runtime";
import { describe, expect, inject, it, onTestFinished, vi } from "vitest";
import { page } from "vitest/browser";

import { mdxComponents } from "@/components/mdx";

import icon from "./fixture.svg";
import { mount } from "./mount";

const compiled = inject("compiled");
const files = import.meta.glob<SolidMdxModule>("./components.mdx", {
  eager: true,
});
const published = files["./components.mdx"];

const Badge = (): JSX.Element => <mark>Custom badge</mark>;

const headings = [
  [2, "Install"],
  [1, "Reference"],
  [3, "Options"],
  [4, "Examples"],
  [5, "Setup"],
  [6, "Parameters"],
] as const;

/** Everything a document exports but its body. */
function metadataOf({
  default: _body,
  toc: _toc,
  ...metadata
}: SolidMdxModule): Record<string, unknown> {
  return { ...metadata };
}

function preview(code: string): SolidMdxModule {
  return evaluate(code, {
    modules: { "./fixture.svg": { __esModule: true, default: icon } },
  });
}

function headingLinks({
  toc,
}: SolidMdxModule): { depth: number; url: string }[] {
  return toc.map(({ depth, url }) => ({ depth, url }));
}

function mountFixture({ default: Body }: SolidMdxModule): HTMLElement {
  const originalFetch = globalThis.fetch;
  const fetchSpy = vi
    .spyOn(globalThis, "fetch")
    .mockImplementation((input, init) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url === "https://api.github.com/repos/example/demo") {
        return Promise.resolve(
          Response.json({ stargazers_count: 42, forks_count: 7 }),
        );
      }
      return originalFetch(input, init);
    });
  const key = "mdx-fixture";
  const previous = sessionStorage.getItem(key);
  sessionStorage.removeItem(key);
  onTestFinished(() => {
    fetchSpy.mockRestore();
    if (previous === null) {
      sessionStorage.removeItem(key);
    } else {
      sessionStorage.setItem(key, previous);
    }
  });
  return mount(() => <Body components={mdxComponents} />);
}

interface SourceMarks {
  sourceLine?: string;
  sourceLineEnd?: string;
}

function marksOf(host: HTMLElement, selector: string): SourceMarks {
  const element = host.querySelector<HTMLElement>(selector);
  return {
    sourceLine: element?.dataset.sourceLine,
    sourceLineEnd: element?.dataset.sourceLineEnd,
  };
}

function textsOf(host: HTMLElement, selector: string): (string | undefined)[] {
  return Array.from(host.querySelectorAll(selector), (element) =>
    element.textContent?.trim(),
  );
}

/** The text of each open tab, or its code without the copy button. */
function openTabs(host: HTMLElement): (string | undefined)[] {
  return Array.from(
    host.querySelectorAll('[role="tabpanel"]:not([hidden])'),
    (panel) => (panel.querySelector("pre") ?? panel).textContent?.trim(),
  );
}

describe("mDX documents", () => {
  it(
    "renders Markdown, expressions and a supplied component without a provider",
    { timeout: 15_000 },
    () => {
      const { default: Body, extractedReferences } = evaluate(compiled.basic);
      const host = mount(() => <Body components={{ Badge }} />);

      expect(host.querySelector("h2#welcome")?.textContent).toBe("Welcome");
      expect(host.querySelector("p")?.textContent).toBe("Total: 4");
      expect(host.querySelector("mark")?.textContent).toBe("Custom badge");
      expect(extractedReferences).toStrictEqual([]);
    },
  );

  it("keeps braces literal in Markdown", { timeout: 15_000 }, () => {
    const { default: Body } = evaluate(compiled.markdown);
    const host = mount(() => <Body />);

    expect(host.querySelector("p")?.textContent).toBe("Literal {2 + 2}");
  });

  it(
    "resolves authored imports only from host bindings",
    { timeout: 15_000 },
    () => {
      expect(() => evaluate(compiled.imported)).toThrow("./host");

      const { default: Body } = evaluate(compiled.imported, {
        modules: { "./host": { label: "From the host" } },
      });
      const host = mount(() => <Body />);

      expect(host.querySelector("p")?.textContent).toBe(
        "Message: From the host",
      );
    },
  );

  it(
    "names missing components when the body is called",
    { timeout: 15_000 },
    () => {
      const { default: renderBody } = evaluate(compiled.basic);

      expect(() => renderBody({})).toThrow("Badge");
    },
  );

  it("rejects a non-component default export", { timeout: 15_000 }, () => {
    expect(() => evaluate("module.exports = { default: 42 };")).toThrow(
      TypeError,
    );
  });

  it(
    "uses the host Solid runtime for reactive event handlers",
    { timeout: 15_000 },
    async () => {
      const { default: Body } = evaluate(compiled.counter, {
        modules: { "solid-js": {}, "@solidjs/web": {} },
      });
      const host = mount(() => <Body />);
      await page.getByRole("button", { name: "Count: 0" }).click();
      flush();

      expect(host.querySelector("button")?.textContent).toBe("Count: 1");
    },
  );

  it("vite and preview export the same metadata", { timeout: 15_000 }, () => {
    const doc = preview(compiled.preview);

    expect(doc.frontmatter).toStrictEqual({ title: "Fixture" });
    expect(headingLinks(doc)).toStrictEqual(
      headings.map(([depth, title]) => ({
        depth,
        url: `#${title.toLowerCase()}`,
      })),
    );
    expect(doc.extractedReferences).toStrictEqual([
      { href: "/guide" },
      { href: "/api" },
      { href: "/guide" },
    ]);
    expect(doc.n).toBe(3);
    expect(metadataOf(doc)).toStrictEqual(metadataOf(published));
  });

  it(
    "the search data holds every heading and passage",
    { timeout: 15_000 },
    () => {
      const { structuredData } = preview(compiled.preview);

      expect(structuredData.headings).toStrictEqual(
        headings.map(([, content]) => ({ id: content.toLowerCase(), content })),
      );
      expect(structuredData.contents).toContainEqual({
        heading: "install",
        content: "Install the package locally.",
      });
    },
  );

  it("the Markdown is what the author wrote", { timeout: 15_000 }, () => {
    const { _markdown: markdown } = preview(compiled.preview);

    expect(markdown).toContain("```npm\nnpm install demo-kit\n```");
    expect(markdown).not.toContain("pnpm add");
  });

  const documents = {
    vite: () => published,
    preview: () => preview(compiled.preview),
    unmarked: () => preview(compiled.unmarked),
  };

  it.each(["preview", "crlf"] as const)(
    "%s marks the original heading and fence lines",
    { timeout: 15_000 },
    (mode) => {
      const host = mountFixture(preview(compiled[mode]));

      expect(marksOf(host, "h2#install")).toStrictEqual({
        sourceLine: "5",
        sourceLineEnd: "5",
      });
      expect(marksOf(host, "figure:has(pre code span)")).toStrictEqual({
        sourceLine: "7",
        sourceLineEnd: "9",
      });
      expect(
        host.querySelector("figure:has(pre code span) figcaption")?.textContent,
      ).toBe("install.ts");
      expect(
        host.querySelector(
          "figure:has(pre code span) :is(code [data-source-line], code [data-source-line-end])",
        ),
      ).toBeNull();
    },
  );

  it.each(["vite", "unmarked"] as const)(
    "%s omits source marks throughout the body",
    { timeout: 15_000 },
    (mode) => {
      const host = mountFixture(documents[mode]());

      expect(host.querySelector<HTMLElement>("h2#install")).not.toBeNull();
      expect(host.querySelector("figure pre code")?.textContent).toContain(
        "const version: number = 3;",
      );
      expect(
        host.querySelector("[data-source-line], [data-source-line-end]"),
      ).toBeNull();
    },
  );

  it.each(["vite", "preview"] as const)(
    "%s renders Markdown with the app's elements",
    { timeout: 15_000 },
    (mode) => {
      const host = mountFixture(documents[mode]());
      const links = headings.map(
        ([depth, title]) =>
          host.querySelector(`h${depth} > a[href="#${title.toLowerCase()}"]`)
            ?.textContent,
      );

      expect(links).toStrictEqual(headings.map(([, title]) => title));
      expect(textsOf(host, 'a[href="/guide"], a[href="/api"]')).toStrictEqual([
        "Guide",
        "API",
        "Guide again",
      ]);
      expect(
        host.querySelector('img[alt="Package icon"]')?.getAttribute("src"),
      ).toBe(icon);
      expect(
        host.querySelector('[role="button"] img[alt="Zoomable diagram"]'),
      ).not.toBeNull();
      expect(textsOf(host, "table th, table td")).toStrictEqual([
        "Option",
        "Default",
        "Color",
        "Blue",
      ]);
    },
  );

  it.each(["vite", "preview"] as const)(
    "%s renders the app's MDX components",
    { timeout: 15_000 },
    async (mode) => {
      const host = mountFixture(documents[mode]());
      const missing = [
        "Next version: 4",
        "Before you begin",
        "Check your version.",
        "Compatibility",
        "Works offline.",
        "New release available",
        "source",
        "main.ts",
        "Start the server.",
      ].filter((label) => !host.textContent?.includes(label));

      expect(missing).toStrictEqual([]);
      expect(textsOf(host, 'a[href="/starter"] h3')).toStrictEqual([
        "Starter kit",
      ]);
      await expect
        .element(page.getByRole("link", { name: "Jump to install" }))
        .toHaveAttribute("href", "#install");
      expect(
        textsOf(host, "button code, button code + span").slice(0, 2),
      ).toStrictEqual(["size?", "number"]);

      const repo = host.querySelector(
        'a[href="https://github.com/example/demo"]',
      );

      await expect
        .poll(() => repo?.textContent)
        .toMatch(/example\/demo.*Stars:\s*42.*Forks:\s*7/u);
    },
  );

  it.each(["vite", "preview"] as const)(
    "%s opens an accordion",
    { timeout: 15_000 },
    async (mode) => {
      mountFixture(documents[mode]());
      const accordion = page.getByRole("button", {
        name: "Where is the config?",
      });

      await expect.element(accordion).toHaveAttribute("aria-expanded", "false");

      await accordion.click();

      await expect.element(accordion).toHaveAttribute("aria-expanded", "true");
      await expect
        .element(page.getByText("Look in the project root."))
        .toBeVisible();
    },
  );

  it.each(["vite", "preview"] as const)(
    "%s switches tabs",
    { timeout: 15_000 },
    async (mode) => {
      const host = mountFixture(documents[mode]());

      expect(textsOf(host, '[role="tab"]')).toStrictEqual([
        "npm",
        "pnpm",
        "yarn",
        "bun",
        "One",
        "Two",
      ]);
      expect(openTabs(host)).toStrictEqual([
        "npm install demo-kit",
        "Second choice",
      ]);

      await page.getByRole("tab", { name: "One" }).click();
      await page.getByRole("tab", { name: "pnpm" }).click();
      flush();

      expect(openTabs(host)).toStrictEqual([
        "pnpm add demo-kit",
        "First choice",
      ]);
    },
  );
});
