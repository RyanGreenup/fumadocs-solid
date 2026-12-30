import { describe, expect, it, vi } from "vitest";

import type { SearchRow } from "../src";

import { fuseSearch, fuzzysortSearch, toSearchableText } from "../src";

vi.setConfig({ testTimeout: 5000 });

const ROWS: SearchRow[] = [
  { rowId: "0", text: "Ada Lovelace London mathematician" },
  { rowId: "1", text: "Alan Turing Manchester logician" },
  { rowId: "2", text: "Grace Hopper New York admiral" },
];

describe("search", () => {
  it("flattens nested values into one string", () => {
    const row = {
      born: new Date(0),
      name: "Ada",
      skip: undefined,
      tags: ["maths", { level: 3 }],
    };

    expect(toSearchableText(row)).toBe("1970-01-01T00:00:00.000Z Ada maths 3");
  });

  it("gives an empty string for values with no text", () => {
    expect(toSearchableText(Symbol("none"))).toBe("");
    expect(toSearchableText(() => "ignored")).toBe("");
  });

  it("finds a row with fuse.js despite a typing mistake", () => {
    const search = fuseSearch()(ROWS);

    expect([...search("Lovelase")]).toStrictEqual(["0"]);
  });

  it("passes options through to fuse.js", () => {
    const exact = fuseSearch({ threshold: 0 })(ROWS);

    expect([...exact("Lovelase")]).toStrictEqual([]);
    expect([...exact("Lovelace")]).toStrictEqual(["0"]);
  });

  it("finds a row with fuzzysort from letters in order", () => {
    const search = fuzzysortSearch()(ROWS);

    expect([...search("turing")]).toStrictEqual(["1"]);
    expect([...search("zzzz")]).toStrictEqual([]);
  });

  it("returns every fuzzysort match", () => {
    const rows = Array.from({ length: 25 }, (_, index) => ({
      rowId: String(index),
      text: "turing",
    }));

    expect([...fuzzysortSearch()(rows)("turing")]).toHaveLength(rows.length);
  });

  it("applies the fuzzysort threshold", () => {
    const loose = fuzzysortSearch({ threshold: 0 })(ROWS);
    const strict = fuzzysortSearch({ threshold: 1 })(ROWS);

    expect([...loose("gh")]).toContain("2");
    expect([...strict("gh")]).toStrictEqual([]);
  });
});
