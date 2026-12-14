import { describe, expect, it, vi } from "vitest";

import type { WalkBar } from "../src/flame-chart/walk-tree";

import {
  CollapsedMap,
  diffScale,
  FlameGraphDataContainer,
  foldedToFrame,
  formatValue,
  getBarColorByPackage,
  getProfilePercentage,
  valueText,
} from "../src";
import { makeColorFunction } from "../src/flame-chart/bar-colors";
import { buildFlameRects } from "../src/flame-chart/flame-rects";
import { functionName, walkTree } from "../src/flame-chart/walk-tree";

vi.setConfig({ testTimeout: 5000 });

const STACKS = "a;b 3\na;c 2\nd 1";
const CHAIN = "a;b;c 100\na;b;d 1";

interface View {
  collapsedMap?: CollapsedMap;
  rangeMin?: number;
  wrapperWidth?: number;
}

const walk = (baseline: string, view: View = {}): WalkBar[] => {
  const data = new FlameGraphDataContainer(foldedToFrame({ baseline }));
  const root = data.getRoot();
  if (root === undefined) {
    throw new Error("The profile has no root");
  }
  const bars: WalkBar[] = [];
  walkTree(
    {
      collapsedMap: view.collapsedMap ?? new CollapsedMap(),
      data,
      direction: "children",
      rangeMax: 1,
      rangeMin: view.rangeMin ?? 0,
      root,
      totalViewTicks: root.value,
      wrapperWidth: view.wrapperWidth ?? 600,
    },
    (bar) => {
      bars.push(bar);
    },
  );
  return bars;
};

describe("value formatting", () => {
  it("scales to the largest unit step", () => {
    expect(valueText(formatValue(1500))).toBe("1.5 K");
    expect(valueText(formatValue(2e9, "ns"))).toBe("2 s");
    expect(valueText(formatValue(1536, "bytes"))).toBe("1.5 KiB");
    expect(valueText(formatValue(0))).toBe("0");
  });

  it("rounds a share to two decimals", () => {
    expect(getProfilePercentage(1, 3)).toBe(33.33);
    expect(getProfilePercentage(1, 0)).toBe(0);
  });
});

describe("walking a tree", () => {
  it("sizes each bar by its share of the view", () => {
    const bars = walk(STACKS);

    expect(bars.map((bar) => bar.label)).toStrictEqual([
      "total",
      "a",
      "b",
      "c",
      "d",
    ]);
    expect(bars.map((bar) => [bar.x, bar.y, bar.width])).toStrictEqual([
      [0, 0, 599],
      [0, 22, 499],
      [0, 44, 299],
      [300, 44, 199],
      [500, 22, 99],
    ]);
  });

  it("skips bars left of the zoomed range", () => {
    const bars = walk(STACKS, { rangeMin: 0.5 });

    expect(bars.map((bar) => bar.label)).toStrictEqual([
      "total",
      "a",
      "c",
      "d",
    ]);
  });

  it("mutes bars of ten pixels or less", () => {
    const bars = walk(CHAIN, { wrapperWidth: 1000 });

    expect(bars.find((bar) => bar.label === "d")?.muted).toBe(true);
    expect(bars.find((bar) => bar.label === "c")?.muted).toBe(false);
  });

  it("ignores the groups of another tree", () => {
    const other = new FlameGraphDataContainer(
      foldedToFrame({ baseline: CHAIN }),
    );
    const bars = walk(CHAIN, {
      collapsedMap: other.buildCollapsedMap(true),
      wrapperWidth: 1000,
    });

    expect(bars.map((bar) => bar.y)).toStrictEqual([0, 22, 44, 66, 66]);
  });

  it("draws nothing without a width", () => {
    expect(walk(STACKS, { wrapperWidth: 0 })).toHaveLength(0);
  });
});

const layout = (collapsing: boolean): ReturnType<typeof buildFlameRects> => {
  const data = new FlameGraphDataContainer(foldedToFrame({ baseline: CHAIN }));
  const root = data.getRoot();
  if (root === undefined) {
    throw new Error("The profile has no root");
  }
  return buildFlameRects({
    getColor: () => "red",
    mutedColor: "gray",
    symbolLabel: "full",
    textAlign: "left",
    walk: {
      collapsedMap: data.buildCollapsedMap(collapsing),
      data,
      direction: "children",
      rangeMax: 1,
      rangeMin: 0,
      root,
      totalViewTicks: root.value,
      wrapperWidth: 1000,
    },
  });
};

describe("flame rects", () => {
  it("labels, colors and measures the bars", () => {
    const { height, rects } = layout(false);

    expect(height).toBe(88);
    expect(rects[0]?.text?.text).toBe("total (101)");
    expect(rects[0]?.fill).toBe("red");
    expect(rects.at(-1)).toMatchObject({ fill: "gray", text: undefined });
  });

  it("shifts the rows under a collapsed group up", () => {
    const { height, rects } = layout(true);

    expect(rects.map((rect) => [rect.label, rect.y])).toStrictEqual([
      ["total", 0],
      ["c", 22],
      ["d", 22],
    ]);
    expect(rects[0]).toMatchObject({ strip: "collapsed" });
    expect(rects[0]?.text?.text).toBe("(3) total (101)");
    expect(height).toBe(44);
  });
});

describe("bar colors", () => {
  it("gives every symbol of a package the same color", () => {
    expect(getBarColorByPackage("net/http.serve", true)).toStrictEqual(
      getBarColorByPackage("net/http.read", true),
    );
  });

  it("scales a diff from the decrease color to the increase color", () => {
    expect(diffScale("default", -100)).toStrictEqual([0, 170, 0]);
    expect(diffScale("default", 0)).toStrictEqual([148, 142, 142]);
    expect(diffScale("default", 250)).toStrictEqual([200, 0, 0]);
    expect(diffScale("diffColorBlind", Number.NaN)).toStrictEqual([
      148, 142, 142,
    ]);
  });

  it("mutes the bars that do not match a search", () => {
    const getColor = makeColorFunction({
      colorScheme: "packageBased",
      isLight: true,
      matchedLabels: new Set(["a"]),
      mutedColor: "gray",
      rangeMax: 1,
      rangeMin: 0,
      topLevel: 0,
      totalTicks: 10,
      totalTicksRight: undefined,
    });
    const item = {
      children: [],
      itemIndexes: [0],
      level: 0,
      parents: undefined,
      start: 0,
      value: 1,
      valueRight: undefined,
    };

    expect(getColor(item, "b")).toBe("gray");
    expect(getColor(item, "a")).toMatch(/^rgb\(/u);
  });
});

describe("function name", () => {
  it("drops the import path and keeps a group count", () => {
    expect(functionName("net/http.(*conn).serve")).toBe("http.(*conn).serve");
    expect(functionName("(3) github.com/lib/pq.query")).toBe("(3) pq.query");
  });
});
