import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { evaluate, type SolidMdxModule } from "solid-mdx/runtime";
import { expect, inject, onTestFinished, test, vi } from "vitest";
import { page } from "vitest/browser";

import { mdxComponents } from "@/components/mdx";

import icon from "./fixture.svg";

const compiled = inject("compiled");
const files = import.meta.glob<SolidMdxModule>("./components.mdx", {
  eager: true,
});
const published = files["./components.mdx"];

function mount(body: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  let dispose: VoidFunction | undefined;
  onTestFinished(() => {
    dispose?.();
    host.remove();
  });
  dispose = render(body, host);
  flush();
  return host;
}

test("renders Markdown, expressions and a supplied component without a provider", () => {
  const { default: Body, extractedReferences } = evaluate(compiled.basic);
  const Badge = () => <mark>Custom badge</mark>;
  const host = mount(() => <Body components={{ Badge }} />);
  expect(host.querySelector("h2#welcome")?.textContent).toBe("Welcome");
  expect(host.querySelector("p")?.textContent).toBe("Total: 4");
  expect(host.querySelector("mark")?.textContent).toBe("Custom badge");
  expect(extractedReferences).toEqual([]);
});

test("keeps braces literal in Markdown", () => {
  const { default: Body } = evaluate(compiled.markdown);
  const host = mount(() => <Body />);
  expect(host.querySelector("p")?.textContent).toBe("Literal {2 + 2}");
});

test("resolves authored imports only from host bindings", () => {
  expect(() => evaluate(compiled.imported)).toThrow("./host");
  const { default: Body } = evaluate(compiled.imported, {
    modules: { "./host": { label: "From the host" } },
  });
  const host = mount(() => <Body />);
  expect(host.querySelector("p")?.textContent).toBe("Message: From the host");
});

test("names missing components when the body is called", () => {
  const { default: Body } = evaluate(compiled.basic);
  expect(() => Body({})).toThrow("Badge");
});

test("rejects a non-component default export", () => {
  expect(() => evaluate("module.exports = { default: 42 };")).toThrow(
    TypeError,
  );
});

test("uses the host Solid runtime for reactive event handlers", async () => {
  const { default: Body } = evaluate(compiled.counter, {
    modules: { "solid-js": {}, "@solidjs/web": {} },
  });
  const host = mount(() => <Body />);
  await page.getByRole("button", { name: "Count: 0" }).click();
  flush();
  expect(host.querySelector("button")?.textContent).toBe("Count: 1");
});

const headings = [
  [2, "Install"],
  [1, "Reference"],
  [3, "Options"],
  [4, "Examples"],
  [5, "Setup"],
  [6, "Parameters"],
] as const;

function preview(code: string) {
  return evaluate(code, {
    modules: { "./fixture.svg": { __esModule: true, default: icon } },
  });
}

function toc({ toc }: SolidMdxModule) {
  return toc.map(({ depth, url }) => ({ depth, url }));
}

test("Vite and preview export the same metadata and authored Markdown", () => {
  const doc = preview(compiled.preview);
  expect(doc.frontmatter).toEqual(published.frontmatter);
  expect(doc.frontmatter).toEqual({ title: "Fixture" });
  expect(toc(doc)).toEqual(toc(published));
  expect(toc(doc)).toEqual(
    headings.map(([depth, title]) => ({
      depth,
      url: `#${title.toLowerCase()}`,
    })),
  );
  expect(doc.structuredData).toEqual(published.structuredData);
  expect(doc.structuredData.headings).toEqual(
    headings.map(([, content]) => ({ id: content.toLowerCase(), content })),
  );
  expect(doc.structuredData.contents).toContainEqual({
    heading: "install",
    content: "Install the package locally.",
  });
  expect(doc._markdown).toBe(published._markdown);
  expect(doc._markdown).toContain("```npm\nnpm install demo-kit\n```");
  expect(doc._markdown).not.toContain("pnpm add");
  expect(doc.extractedReferences).toEqual(published.extractedReferences);
  expect(doc.extractedReferences).toEqual([
    { href: "/guide" },
    { href: "/api" },
    { href: "/guide" },
  ]);
  expect(doc.n).toBe(3);
  expect(published.n).toBe(3);
});

function mountFixture({ default: Body }: SolidMdxModule) {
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
    if (previous === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, previous);
  });
  return mount(() => <Body components={mdxComponents} />);
}

test.each(["preview", "crlf"] as const)(
  "%s marks the original heading and fence lines",
  (mode) => {
    const host = mountFixture(preview(compiled[mode]));
    const heading = host.querySelector("h2#install");
    const figure = host.querySelector("figure:has(pre code span)");
    expect(heading?.getAttribute("data-source-line")).toBe("5");
    expect(heading?.getAttribute("data-source-line-end")).toBe("5");
    expect(figure?.querySelector("figcaption")?.textContent).toBe("install.ts");
    expect(figure?.getAttribute("data-source-line")).toBe("7");
    expect(figure?.getAttribute("data-source-line-end")).toBe("9");
    expect(
      figure?.querySelector(
        "code [data-source-line], code [data-source-line-end]",
      ),
    ).toBeNull();
  },
);

test.each(["vite", "unmarked"])(
  "%s omits source marks throughout the body",
  (mode) => {
    const host = mountFixture(
      mode === "vite" ? published : preview(compiled.unmarked),
    );
    expect(host.querySelector("h2#install")).not.toBeNull();
    expect(host.querySelector("figure pre code")?.textContent).toContain(
      "const version: number = 3;",
    );
    expect(
      host.querySelector("[data-source-line], [data-source-line-end]"),
    ).toBeNull();
  },
);

test.each(["vite", "preview"])(
  "%s renders the app's MDX components",
  async (mode) => {
    const host = mountFixture(
      mode === "vite" ? published : preview(compiled.preview),
    );
    for (const [depth, title] of headings) {
      const link = host.querySelector(
        `h${depth} > a[href="#${title.toLowerCase()}"]`,
      );
      expect(link?.textContent).toBe(title);
    }
    expect(host.innerText).toContain("Next version: 4");
    expect(
      Array.from(
        host.querySelectorAll('a[href="/guide"]'),
        (a) => a.textContent,
      ),
    ).toEqual(["Guide", "Guide again"]);
    expect(host.querySelector('a[href="/api"]')?.textContent).toBe("API");
    expect(
      host.querySelector('img[alt="Package icon"]')?.getAttribute("src"),
    ).toBe(icon);
    expect(
      host.querySelector('[role="button"] img[alt="Zoomable diagram"]'),
    ).not.toBeNull();
    expect(
      Array.from(
        host.querySelectorAll("table th, table td"),
        (cell) => cell.textContent,
      ),
    ).toEqual(["Option", "Default", "Color", "Blue"]);
    expect(host.querySelector('a[href="/starter"] h3')?.textContent).toBe(
      "Starter kit",
    );
    for (const label of [
      "Before you begin",
      "Check your version.",
      "Compatibility",
      "Works offline.",
      "New release available",
      "source",
      "main.ts",
      "Start the server.",
    ]) {
      expect(host.innerText).toContain(label);
    }
    await expect
      .element(page.getByRole("link", { name: "Jump to install" }))
      .toHaveAttribute("href", "#install");
    expect(host.querySelector("button code")?.textContent).toBe("size?");
    expect(host.querySelector("button code + span")?.textContent).toBe(
      "number",
    );
    const repo = host.querySelector(
      'a[href="https://github.com/example/demo"]',
    );
    await expect
      .poll(() => repo?.textContent)
      .toMatch(/example\/demo.*Stars:\s*42.*Forks:\s*7/);

    const accordion = page.getByRole("button", {
      name: "Where is the config?",
    });
    await expect.element(accordion).toHaveAttribute("aria-expanded", "false");
    await accordion.click();
    await expect.element(accordion).toHaveAttribute("aria-expanded", "true");
    await expect
      .element(page.getByText("Look in the project root."))
      .toBeVisible();

    const tabs = host.querySelectorAll('[role="tab"]');
    expect(Array.from(tabs, (tab) => tab.textContent?.trim())).toEqual([
      "npm",
      "pnpm",
      "yarn",
      "bun",
      "One",
      "Two",
    ]);
    const selected = () =>
      Array.from(
        host.querySelectorAll('[role="tabpanel"]:not([hidden])'),
        (panel) => (panel.querySelector("pre") ?? panel).textContent?.trim(),
      );
    expect(selected()).toEqual(["npm install demo-kit", "Second choice"]);
    await page.getByRole("tab", { name: "One" }).click();
    await page.getByRole("tab", { name: "pnpm" }).click();
    flush();
    expect(selected()).toEqual(["pnpm add demo-kit", "First choice"]);
  },
);
