import type { Root as PageTreeRoot } from "fumadocs-core/page-tree";
import type { Mock } from "vitest";

import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { TreeContextProvider } from "@/contexts/tree";
import { FrameworkContext } from "@/framework";
import { present } from "@/utils/present";

import {
  SidebarContent,
  SidebarFolder,
  SidebarFolderContent,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
  SidebarProvider,
  SidebarSeparator,
} from "./base";
import { SidebarTreeCursor } from "./cursor";
import { createPageTreeRenderer } from "./page-tree";

const SidebarPageTree = createPageTreeRenderer({
  SidebarFolder,
  SidebarFolderContent,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
  SidebarSeparator,
});

const tree: PageTreeRoot = {
  name: "Docs",
  children: [
    { type: "page", name: "Intro", url: "/docs" },
    { type: "separator", name: "Guides" },
    {
      type: "folder",
      $id: "charts",
      name: "Charts",
      children: [
        { type: "page", name: "Bar", url: "/docs/charts/bar" },
        { type: "page", name: "Line", url: "/docs/charts/line" },
      ],
    },
    {
      type: "folder",
      $id: "api",
      name: "API",
      collapsible: false,
      index: { type: "page", name: "API", url: "/docs/api" },
      children: [{ type: "page", name: "Client", url: "/docs/api/client" }],
    },
  ],
};

let cleanup!: (() => void) | undefined;

function mount(initialPath = "/docs"): {
  host: HTMLElement;
  push: Mock<(url: string) => string>;
} {
  const [pathname, setPathname] = createSignal(initialPath);
  const push = vi.fn<(url: string) => string>((url) => setPathname(url));
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <FrameworkContext
        value={{
          pathname,
          router: {
            push: (value) => {
              push(value);
            },
            replace: (value) => {
              push(value);
            },
          },
        }}
      >
        <TreeContextProvider tree={tree}>
          <SidebarProvider>
            <SidebarContent>
              {() => (
                <nav id="nd-sidebar">
                  <SidebarPageTree />
                </nav>
              )}
            </SidebarContent>
            <SidebarTreeCursor />
          </SidebarProvider>
        </TreeContextProvider>
      </FrameworkContext>
    ),
    host,
  );
  cleanup = () => {
    dispose();
    host.remove();
  };
  flush();
  return { host, push };
}

function labelOf(row: Element): string | undefined {
  return row.querySelector("[data-slot=tree-label]")?.textContent.trim();
}

function rows(host: HTMLElement): (string | undefined)[] {
  return [...host.querySelectorAll("[role=treeitem]")].map((row) =>
    labelOf(row),
  );
}

function item(host: HTMLElement, name: string): HTMLElement {
  const found = [...host.querySelectorAll<HTMLElement>("[role=treeitem]")].find(
    (el) => labelOf(el) === name,
  );
  return present(found, name);
}

function press(
  target: EventTarget,
  key: string,
  init: KeyboardEventInit = {},
): void {
  target.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      cancelable: true,
      ...init,
    }),
  );
  flush();
}

function cursor(host: HTMLElement): string | undefined {
  return host.querySelector("[data-cursor]")?.textContent.trim();
}

/** Presses a key with Alt, and returns the label of the row under the cursor. */
function alt(host: HTMLElement, key: string): string | undefined {
  press(document.activeElement ?? document.body, key.toLowerCase(), {
    altKey: true,
    code: `Key${key}`,
  });
  return cursor(host);
}

function isExpanded(host: HTMLElement, name: string): string | null {
  return item(host, name).getAttribute("aria-expanded");
}

describe("sidebar page tree", () => {
  beforeAll(() => {
    vi.stubGlobal("matchMedia", (query: string): Partial<MediaQueryList> => ({
      matches: false,
      media: query,
      addEventListener: vi.fn<() => void>(),
      removeEventListener: vi.fn<() => void>(),
    }));
  });

  afterEach(() => cleanup?.());

  it(
    "the page tree is one navigation tree named after its root",
    { timeout: 5000 },
    () => {
      const { host } = mount("/docs/charts/line");

      expect(
        host.querySelector("[role=tree]")?.getAttribute("aria-label"),
      ).toBe("Docs");
      expect(rows(host)).toStrictEqual([
        "Intro",
        "Charts",
        "Bar",
        "Line",
        "API",
        "Client",
      ]);
      expect(host.querySelector("p")?.getAttribute("aria-hidden")).toBe("true");
    },
  );

  it("the current page is the tree's only tab stop", { timeout: 5000 }, () => {
    const { host } = mount("/docs/charts/line");
    const line = item(host, "Line");
    const tabStops = [
      ...host.querySelectorAll<HTMLElement>("[role=treeitem]"),
    ].filter((el) => el.tabIndex === 0);

    expect(line.getAttribute("aria-current")).toBe("page");
    expect(tabStops).toStrictEqual([line]);
  });

  it("arrow keys move and expand", { timeout: 5000 }, () => {
    const { host } = mount("/docs");

    expect(rows(host)).not.toContain("Bar");

    const intro = item(host, "Intro");
    intro.focus();
    press(intro, "ArrowDown");
    const charts = item(host, "Charts");

    expect(document.activeElement).toBe(charts);

    press(charts, "ArrowRight");

    expect(isExpanded(host, "Charts")).toBe("true");
    expect(rows(host)).toContain("Bar");

    press(charts, "ArrowRight");

    expect(document.activeElement).toBe(item(host, "Bar"));
  });

  it(
    "the left arrow key goes to the parent, then collapses it",
    { timeout: 5000 },
    () => {
      const { host } = mount("/docs/charts/bar");
      const charts = item(host, "Charts");
      const bar = item(host, "Bar");
      bar.focus();
      press(bar, "ArrowLeft");

      expect(document.activeElement).toBe(charts);

      press(charts, "ArrowLeft");

      expect(isExpanded(host, "Charts")).toBe("false");
    },
  );

  it("a folder that isn't collapsible stays open", { timeout: 5000 }, () => {
    const { host } = mount("/docs");
    const api = item(host, "API");

    expect(api.getAttribute("aria-expanded")).toBe("true");

    api.focus();
    press(api, "ArrowLeft");

    expect(rows(host)).toContain("Client");
  });

  it(
    "alt+J/K move the remote cursor without moving focus",
    { timeout: 5000 },
    () => {
      const { host } = mount("/docs");
      const outside = document.createElement("button");
      document.body.append(outside);
      outside.focus();
      try {
        expect([alt(host, "J"), alt(host, "J"), alt(host, "K")]).toStrictEqual([
          "Intro",
          "Charts",
          "Intro",
        ]);
        expect(document.activeElement).toBe(outside);

        press(outside, "Escape");

        expect(cursor(host)).toBeUndefined();
      } finally {
        outside.remove();
      }
    },
  );

  it(
    "alt+L expands and enters a folder, Alt+H goes to the parent and collapses it",
    { timeout: 5000 },
    () => {
      const { host } = mount("/docs");

      expect([alt(host, "J"), alt(host, "J"), alt(host, "L")]).toStrictEqual([
        "Intro",
        "Charts",
        "Charts",
      ]);
      expect(isExpanded(host, "Charts")).toBe("true");
      expect([alt(host, "L"), alt(host, "H"), alt(host, "H")]).toStrictEqual([
        "Bar",
        "Charts",
        "Charts",
      ]);
      expect(isExpanded(host, "Charts")).toBe("false");
    },
  );

  it("alt+Enter opens the page under the cursor", { timeout: 5000 }, () => {
    const { host, push } = mount("/docs");

    expect([alt(host, "J"), alt(host, "J"), alt(host, "J")]).toStrictEqual([
      "Intro",
      "Charts",
      "API",
    ]);

    press(document.body, "Enter", { altKey: true, code: "Enter" });

    expect(push).toHaveBeenCalledWith("/docs/api");
  });
});
