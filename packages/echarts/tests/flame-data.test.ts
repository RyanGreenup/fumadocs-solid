import { describe, expect, it, vi } from "vitest";

import type { LevelItem } from "../src";

import { FlameGraphDataContainer, foldedToFrame } from "../src";
import { murmurhash3 } from "../src/flame-chart/murmur3";

const STACKS = "a;b 3\na;c 2\nd 1";
// "x" is called from two places
const SHARED = "a;x 2\nb;x 3";
// "a" and "b" each have one child that holds nearly all of their value
const CHAIN = "a;b;c 100\na;b;d 1";

vi.setConfig({ testTimeout: 5000 });

const rootOf = (data: FlameGraphDataContainer): LevelItem => {
  const root = data.getRoot();
  if (root === undefined) {
    throw new Error("The profile has no root");
  }
  return root;
};

const container = (baseline: string): FlameGraphDataContainer =>
  new FlameGraphDataContainer(foldedToFrame({ baseline }));

describe("murmurhash3", () => {
  it("matches the reference values", () => {
    expect(murmurhash3("")).toBe(0);
    expect(murmurhash3("hello")).toBe(613_153_351);
  });
});

describe("folded stacks", () => {
  it("become nested-set columns in depth-first order", () => {
    expect(foldedToFrame({ baseline: STACKS, unit: "ns" })).toStrictEqual({
      label: ["total", "a", "b", "c", "d"],
      level: [0, 1, 2, 2, 1],
      self: [0, 0, 3, 2, 1],
      unit: "ns",
      value: [6, 5, 3, 2, 1],
    });
  });

  it("skip blank lines and comments", () => {
    const frame = foldedToFrame({ baseline: "# cpu\n\na 1\n" });

    expect(frame.label).toStrictEqual(["total", "a"]);
  });

  it("make a diff profile when there is a comparison", () => {
    const frame = foldedToFrame({ baseline: "a 4\nb 1", comparison: "a 1" });

    expect(frame.value).toStrictEqual([5, 4, 1]);
    expect(frame.valueRight).toStrictEqual([1, 1, 0]);
    expect(frame.selfRight).toStrictEqual([0, 1, 0]);
  });

  it("report a line that cannot be parsed", () => {
    expect(() => foldedToFrame({ baseline: "a;b" })).toThrow(
      "Cannot parse line: a;b",
    );
  });

  it("report an empty baseline", () => {
    expect(() => foldedToFrame({ baseline: " \n" })).toThrow(
      "No stacks found in the baseline.",
    );
  });
});

describe("data container", () => {
  it("rejects a frame with one comparison column", () => {
    const frame = { ...foldedToFrame({ baseline: STACKS }), valueRight: [] };

    expect(() => new FlameGraphDataContainer(frame)).toThrow(
      "valueRight and selfRight have to be present together",
    );
  });

  it("links the rows into levels and places each item", () => {
    const data = container(STACKS);
    const levels = data.getLevels();
    const starts = levels.map((level) => level.map((item) => item.start));

    expect(starts).toStrictEqual([[0], [0, 5], [0, 3]]);
    expect(data.getRoot()?.value).toBe(6);
    expect(levels[2]?.[1]?.parents?.[0]).toBe(levels[1]?.[0]);
  });

  it("is not a diff without comparison columns", () => {
    const data = container(STACKS);

    expect(data.isDiffFlamegraph()).toBe(false);
    expect(data.getRoot()?.valueRight).toBeUndefined();
  });

  it("merges the callers and callees of a symbol", () => {
    const { callees, callers } = container(SHARED).getSandwichLevels("x");

    expect(
      callees.map((level) => level.map((item) => item.value)),
    ).toStrictEqual([[5]]);
    // The symbol is on the bottom. Each caller keeps its own chain up to
    // the root, sized by what it passed down to the symbol
    expect(
      callers.map((level) => level.map((item) => item.value)),
    ).toStrictEqual([[2, 3], [2, 3], [5]]);
    expect(callers[1]?.map((item) => item.start)).toStrictEqual([0, 2]);
    expect(callers[2]?.[0]?.itemIndexes).toStrictEqual([2, 4]);
  });

  it("counts a recursive symbol once in its sandwich", () => {
    const { callees, callers } =
      container("main;f;f;g 10").getSandwichLevels("f");

    expect(
      callees.map((level) => level.map((item) => item.value)),
    ).toStrictEqual([[10], [10], [10]]);
    expect(callers.at(-1)?.map((item) => item.value)).toStrictEqual([10]);
    expect(callers[0]?.map((item) => item.value)).toStrictEqual([10]);
  });

  it("has no sandwich for an unknown symbol", () => {
    expect(container(STACKS).getSandwichLevels("nope")).toStrictEqual({
      callees: [],
      callers: [],
    });
  });

  it("groups a chain of only children, collapsed", () => {
    const data = container(CHAIN);
    const map = data.buildCollapsedMap(true);
    const group = map.get(rootOf(data));

    expect(map.size()).toBe(3);
    expect(group?.collapsed).toBe(true);
    expect(group?.items.map((item) => item.level)).toStrictEqual([0, 1, 2]);
    expect(data.buildCollapsedMap(false).size()).toBe(0);
  });

  it("expands one group without changing the map it came from", () => {
    const data = container(CHAIN);
    const map = data.buildCollapsedMap(true);
    const root = rootOf(data);
    const expanded = map.setCollapsedStatus(root, false);

    expect(expanded.get(root)?.collapsed).toBe(false);
    expect(map.get(root)?.collapsed).toBe(true);
    expect(expanded.setAllCollapsedStatus(true).get(root)?.collapsed).toBe(
      true,
    );
  });
});
