import { checkServer, mount } from "@ui-sdk/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { present } from "@/utils/present";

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

interface FakeEntry {
  target: Element;
  intersectionRatio: number;
}

const observers: FakeObserver[] = [];

class FakeObserver {
  public observed = new Set<Element>();
  private readonly callback: (entries: FakeEntry[]) => void;
  public constructor(callback: (entries: FakeEntry[]) => void) {
    this.callback = callback;
    observers.push(this);
  }
  public observe(element: Element): void {
    this.observed.add(element);
  }
  public unobserve(element: Element): void {
    this.observed.delete(element);
  }
  public disconnect(): void {
    this.observed.clear();
  }
  /** report these headings as fully visible and every other observed one as hidden */
  public show(...ids: string[]): void {
    this.callback(
      [...this.observed].map((target) => ({
        target,
        intersectionRatio: ids.includes(target.id) ? 1 : 0,
      })),
    );
  }
}

const link = (view: View, url: string): HTMLElement =>
  present(view.part("item", url), url);

const activeOf = (view: View): string[] =>
  items
    .filter((item) => link(view, item.url).dataset.active === "true")
    .map((item) => item.url);

describe("table of contents", () => {
  beforeEach(() => {
    observers.length = 0;
    vi.stubGlobal("IntersectionObserver", FakeObserver);
    for (const { url } of items) {
      const heading = document.createElement("h2");
      heading.id = url.slice(1);
      document.body.append(heading);
    }
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
  });

  it(
    "items link to their heading and none is active before scrolling",
    { timeout: 5000 },
    () => {
      const view = mount(toc, { items }, markup);
      try {
        for (const { url } of items) {
          const part = link(view, url);

          expect(part.getAttribute("href")).toBe(url);
          expect(part.dataset.active).toBe("false");
          expect(part.hasAttribute("aria-current")).toBe(false);
        }
      } finally {
        view.unmount();
      }
    },
  );

  it(
    "items stay active while their heading is visible",
    { timeout: 5000 },
    async () => {
      const view = mount(toc, { items }, markup);
      try {
        expect(observers).toHaveLength(1);

        observers[0]?.show("b", "c");
        await view.settle();

        expect(activeOf(view)).toStrictEqual(["#b", "#c"]);
        expect(link(view, "#b").getAttribute("aria-current")).toBe("location");
        expect(link(view, "#c").hasAttribute("aria-current")).toBe(false);
      } finally {
        view.unmount();
      }
    },
  );

  it(
    "single marks only the first visible heading",
    { timeout: 5000 },
    async () => {
      const view = mount(toc, { items, single: true }, markup);
      try {
        observers[0]?.show("b", "c");
        await view.settle();

        expect(activeOf(view)).toStrictEqual(["#b"]);
      } finally {
        view.unmount();
      }
    },
  );

  it(
    "clicking an item makes it the active one",
    { timeout: 5000 },
    async () => {
      const view = mount(toc, { items }, markup);
      try {
        await view.click(link(view, "#c"));

        expect(activeOf(view)).toStrictEqual(["#c"]);
      } finally {
        view.unmount();
      }
    },
  );

  it(
    "headings are watched once however many items there are, and released on unmount",
    { timeout: 5000 },
    () => {
      const view = mount(toc, { items }, markup);

      expect(observers).toHaveLength(1);
      expect(observers[0]?.observed.size).toBe(3);

      view.unmount();

      expect(observers[0]?.observed.size).toBe(0);
    },
  );

  it("renders on the server", { timeout: 5000 }, () => {
    expect(() => {
      checkServer(toc, { items }, markup);
    }).not.toThrow();
  });
});
