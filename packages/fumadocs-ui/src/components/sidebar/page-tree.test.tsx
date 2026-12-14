import type * as PageTree from "fumadocs-core/page-tree";

import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeAll, expect, test, vi } from "vitest";

import { TreeContextProvider } from "@/contexts/tree";
import { FrameworkContext } from "@/framework";

import * as Base from "./base";
import { SidebarTreeCursor } from "./cursor";
import { createPageTreeRenderer } from "./page-tree";

const SidebarPageTree = createPageTreeRenderer(Base);

const tree: PageTree.Root = {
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

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
});

let cleanup: (() => void) | undefined;
afterEach(() => cleanup?.());

function mount(initialPath = "/docs") {
  const [pathname, setPathname] = createSignal(initialPath);
  const push = vi.fn((url: string) => setPathname(url));
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <FrameworkContext value={{ pathname, router: { push, replace: push } }}>
        <TreeContextProvider tree={tree}>
          <Base.SidebarProvider>
            <Base.SidebarContent>
              {() => (
                <nav id="nd-sidebar">
                  <SidebarPageTree />
                </nav>
              )}
            </Base.SidebarContent>
            <SidebarTreeCursor />
          </Base.SidebarProvider>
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

function rows(host: HTMLElement) {
  return [...host.querySelectorAll<HTMLElement>("[role=treeitem]")].map(
    (item) => item.querySelector("[data-slot=tree-label]")!.textContent!.trim(),
  );
}

function item(host: HTMLElement, name: string) {
  return [...host.querySelectorAll<HTMLElement>("[role=treeitem]")].find(
    (el) =>
      el.querySelector("[data-slot=tree-label]")!.textContent!.trim() === name,
  )!;
}

function press(target: EventTarget, key: string, init: KeyboardEventInit = {}) {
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

function cursor(host: HTMLElement) {
  return host.querySelector("[data-cursor]")?.textContent?.trim() ?? null;
}

test("the page tree is one navigation tree with the current page as its tab stop", () => {
  const { host } = mount("/docs/charts/line");
  const root = host.querySelector("[role=tree]")!;
  expect(root.getAttribute("aria-label")).toBe("Docs");
  expect(rows(host)).toEqual([
    "Intro",
    "Charts",
    "Bar",
    "Line",
    "API",
    "Client",
  ]);
  const line = item(host, "Line");
  expect(line.getAttribute("aria-current")).toBe("page");
  expect(line.tabIndex).toBe(0);
  expect(
    [...host.querySelectorAll("[role=treeitem]")].filter(
      (el) => (el as HTMLElement).tabIndex === 0,
    ),
  ).toHaveLength(1);
  expect(host.querySelector("p")!.getAttribute("aria-hidden")).toBe("true");
});

test("arrow keys move, expand and collapse", () => {
  const { host } = mount("/docs");
  expect(rows(host)).not.toContain("Bar");
  const intro = item(host, "Intro");
  intro.focus();
  press(intro, "ArrowDown");
  const charts = item(host, "Charts");
  expect(document.activeElement).toBe(charts);
  press(charts, "ArrowRight");
  expect(charts.getAttribute("aria-expanded")).toBe("true");
  expect(rows(host)).toContain("Bar");
  press(charts, "ArrowRight");
  expect(document.activeElement).toBe(item(host, "Bar"));
  press(document.activeElement!, "ArrowLeft");
  expect(document.activeElement).toBe(charts);
  press(charts, "ArrowLeft");
  expect(charts.getAttribute("aria-expanded")).toBe("false");
});

test("a folder that isn't collapsible stays open", () => {
  const { host } = mount("/docs");
  const api = item(host, "API");
  expect(api.getAttribute("aria-expanded")).toBe("true");
  api.focus();
  press(api, "ArrowLeft");
  expect(rows(host)).toContain("Client");
});

test("Alt+J/K move the remote cursor without moving focus", () => {
  const { host } = mount("/docs");
  const outside = document.createElement("button");
  document.body.append(outside);
  outside.focus();
  try {
    press(outside, "j", { altKey: true, code: "KeyJ" });
    expect(cursor(host)).toBe("Intro");
    press(outside, "j", { altKey: true, code: "KeyJ" });
    expect(cursor(host)).toBe("Charts");
    press(outside, "k", { altKey: true, code: "KeyK" });
    expect(cursor(host)).toBe("Intro");
    expect(document.activeElement).toBe(outside);
    press(outside, "Escape");
    expect(cursor(host)).toBeNull();
  } finally {
    outside.remove();
  }
});

test("Alt+L expands, enters and opens; Alt+H collapses and goes to the parent", () => {
  const { host, push } = mount("/docs");
  const body = document.body;
  press(body, "j", { altKey: true, code: "KeyJ" });
  press(body, "j", { altKey: true, code: "KeyJ" });
  expect(cursor(host)).toBe("Charts");
  press(body, "l", { altKey: true, code: "KeyL" });
  expect(item(host, "Charts").getAttribute("aria-expanded")).toBe("true");
  press(body, "l", { altKey: true, code: "KeyL" });
  expect(cursor(host)).toBe("Bar");
  press(body, "h", { altKey: true, code: "KeyH" });
  expect(cursor(host)).toBe("Charts");
  press(body, "h", { altKey: true, code: "KeyH" });
  expect(item(host, "Charts").getAttribute("aria-expanded")).toBe("false");
  press(body, "j", { altKey: true, code: "KeyJ" });
  expect(cursor(host)).toBe("API");
  press(body, "Enter", { altKey: true, code: "Enter" });
  expect(push).toHaveBeenCalledWith("/docs/api");
});
