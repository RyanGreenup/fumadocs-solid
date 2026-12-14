import { describe, expect, it, vi } from "vitest";

import { getColWidthStyle, measureHeaderWidthRem } from "../src/column-width";

vi.setConfig({ testTimeout: 5000 });

describe("column width", () => {
  it("uses cssWidth as a basis that does not shrink", () => {
    const style = getColWidthStyle({
      columnDef: { header: "Name", meta: { cssWidth: "10rem" } },
      size: 150,
    });

    expect(style).toStrictEqual({ flex: "150 0 10rem", "min-width": "0" });
  });

  it("is fully flexible without a string header", () => {
    const style = getColWidthStyle({ columnDef: {}, size: 80 });

    expect(style).toStrictEqual({ flex: "80 1 0rem", "min-width": "0" });
  });

  it("measures header text in steps of a quarter rem", () => {
    const width = measureHeaderWidthRem("Department");

    expect(width).toBeGreaterThan(1.5);
    expect((width * 4) % 1).toBe(0);
  });

  it("reserves room for the sort and filter controls", () => {
    const columnDef = { header: "Department" };
    const bare = measureHeaderWidthRem("Department") + 1.5;
    const plain = getColWidthStyle({ columnDef, size: 1 });
    const full = getColWidthStyle({
      columnDef,
      controls: { canFilter: true, canSort: true },
      size: 1,
    });

    expect(plain["min-width"]).toBe(`${bare}rem`);
    expect(full["min-width"]).toBe(`${bare + 2.75}rem`);
  });
});
