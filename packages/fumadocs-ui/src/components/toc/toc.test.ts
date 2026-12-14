import { checkServer, mount } from "@ui-sdk/core/testing";
import { afterEach, beforeEach, expect, test } from "vitest";

import { toc } from "./toc";

const items = [
  { url: "#a", depth: 2 },
  { url: "#b", depth: 2 },
  { url: "#c", depth: 3 },
];

const markup = `<root><scroll-area><list>${items
  .map((item) => `<item value="${item.url}">${item.url}</item>`)
  .join("")}</list></scroll-area></root>`;

type View = ReturnType<typeof mount<typeof toc>>;

let observers: FakeObserver[] = [];

class FakeObserver {
  observed = new Set<Element>();
  constructor(readonly callback: IntersectionObserverCallback) {
    observers.push(this);
  }
  observe(element: Element) {
    this.observed.add(element);
  }
  unobserve(element: Element) {
    this.observed.delete(element);
  }
  disconnect() {
    this.observed.clear();
  }
  /** report these headings as fully visible and every other observed one as hidden */
  show(...ids: string[]) {
    this.callback(
      [...this.observed].map((target) => ({
        target,
        intersectionRatio: ids.includes(target.id) ? 1 : 0,
        rootBounds: null,
      })) as unknown as IntersectionObserverEntry[],
      this as unknown as IntersectionObserver,
    );
  }
}

beforeEach(() => {
  observers = [];
  globalThis.IntersectionObserver =
    FakeObserver as unknown as typeof IntersectionObserver;
  for (const { url } of items) {
    const heading = document.createElement("h2");
    heading.id = url.slice(1);
    document.body.append(heading);
  }
});

afterEach(() => {
  document.body.innerHTML = "";
});

const link = (view: View, url: string) => view.part("item", url)!;

const activeOf = (view: View) =>
  items
    .filter(
      (item) => link(view, item.url).getAttribute("data-active") === "true",
    )
    .map((item) => item.url);

test("items link to their heading and none is active before scrolling", () => {
  const view = mount(toc, { items }, markup);
  try {
    for (const { url } of items) {
      const part = link(view, url);
      expect(part.getAttribute("href")).toBe(url);
      expect(part.getAttribute("data-active")).toBe("false");
      expect(part.hasAttribute("aria-current")).toBe(false);
    }
  } finally {
    view.unmount();
  }
});

test("items stay active while their heading is visible", async () => {
  const view = mount(toc, { items }, markup);
  try {
    expect(observers).toHaveLength(1);
    observers[0]?.show("b", "c");
    await view.settle();
    expect(activeOf(view)).toEqual(["#b", "#c"]);
    expect(link(view, "#b").getAttribute("aria-current")).toBe("location");
    expect(link(view, "#c").hasAttribute("aria-current")).toBe(false);
  } finally {
    view.unmount();
  }
});

test("single marks only the first visible heading", async () => {
  const view = mount(toc, { items, single: true }, markup);
  try {
    observers[0]?.show("b", "c");
    await view.settle();
    expect(activeOf(view)).toEqual(["#b"]);
  } finally {
    view.unmount();
  }
});

test("clicking an item makes it the active one", async () => {
  const view = mount(toc, { items }, markup);
  try {
    await view.click(link(view, "#c"));
    expect(activeOf(view)).toEqual(["#c"]);
  } finally {
    view.unmount();
  }
});

test("headings are watched once however many items there are, and released on unmount", () => {
  const view = mount(toc, { items }, markup);
  expect(observers).toHaveLength(1);
  expect(observers[0]?.observed.size).toBe(3);
  view.unmount();
  expect(observers[0]?.observed.size).toBe(0);
});

test("renders on the server", () => {
  checkServer(toc, { items }, markup);
});
