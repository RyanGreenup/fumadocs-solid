import { FlameGraphDataContainer, foldedToFrame } from "@ryangreenup/echarts";
import { describe, expect, it, vi } from "vitest";

import type { TopTableRow } from "../src/top-table-rows";

import { buildTopTableRows, formatDiff } from "../src/top-table-rows";

vi.setConfig({ testTimeout: 5000 });

const rows = (
  baseline: string,
  comparison?: string,
  matched?: ReadonlySet<string>,
): Map<string, TopTableRow> => {
  const data = new FlameGraphDataContainer(
    foldedToFrame({ baseline, comparison }),
  );
  return new Map(
    buildTopTableRows(data, matched).map((row) => [row.label, row]),
  );
};

describe("top table rows", () => {
  it("sum a symbol over every place it appears", () => {
    const table = rows("a;x 2\nb;x 3\na 1");

    expect(table.get("x")).toMatchObject({ self: 5, total: 5 });
    expect(table.get("a")).toMatchObject({ self: 1, total: 3 });
    expect(table.get("total")?.totalPercent).toBe(100);
    expect(table.get("a")?.selfPercent).toBeCloseTo(16.67, 2);
  });

  it("count a recursive call once", () => {
    const table = rows("f;f;f 4");

    expect(table.get("f")).toMatchObject({ self: 4, total: 4 });
  });

  it("keep only the symbols that match the search", () => {
    const table = rows("a;b 1\nc 1", undefined, new Set(["b"]));

    expect([...table.keys()]).toStrictEqual(["b"]);
  });

  it("compare each side's share in a diff", () => {
    const table = rows("a 3\ngone 1", "a 1\nfresh 1");

    expect(table.get("a")).toMatchObject({
      comparisonPercent: 50,
      totalPercent: 75,
    });
    expect(table.get("a")?.diff).toBeCloseTo(-33.33, 2);
    expect(table.get("gone")?.diff).toBe(-100);
    expect(table.get("fresh")?.diff).toBe(Number.POSITIVE_INFINITY);
  });
});

describe("diff text", () => {
  it("names a symbol that is new or gone", () => {
    expect(formatDiff(Number.POSITIVE_INFINITY)).toBe("new");
    expect(formatDiff(-100)).toBe("removed");
  });

  it("signs a change", () => {
    expect(formatDiff(12.34)).toBe("+12.3%");
    expect(formatDiff(-5)).toBe("-5.0%");
    expect(formatDiff(0)).toBe("0.0%");
  });
});
