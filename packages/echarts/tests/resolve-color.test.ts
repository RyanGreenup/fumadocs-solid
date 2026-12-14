import { describe, expect, it, vi } from "vitest";

import { NAMED_COLORS, resolveColor } from "../src";

vi.setConfig({ testTimeout: 5000 });

const PALETTE = ["#111111", "#222222", "#333333"];

describe("resolveColor", () => {
  it("cycles the palette for undefined and empty colors", () => {
    expect(resolveColor({ color: undefined, idx: 0, palette: PALETTE })).toBe(
      "#111111",
    );
    expect(resolveColor({ color: "", idx: 1, palette: PALETTE })).toBe(
      "#222222",
    );
    expect(resolveColor({ color: undefined, idx: 3, palette: PALETTE })).toBe(
      "#111111",
    );
  });

  it("passes concrete CSS colors through untouched", () => {
    expect(resolveColor({ color: "#abcdef", idx: 0, palette: PALETTE })).toBe(
      "#abcdef",
    );
    expect(
      resolveColor({ color: "rgb(1, 2, 3)", idx: 0, palette: PALETTE }),
    ).toBe("rgb(1, 2, 3)");
    expect(
      resolveColor({ color: "hsl(200 50% 50%)", idx: 0, palette: PALETTE }),
    ).toBe("hsl(200 50% 50%)");
  });

  it("resolves named colors from the caller map before NAMED_COLORS", () => {
    const colorMap = { blue: "#000fff" };

    expect(
      resolveColor({ color: "Blue", colorMap, idx: 0, palette: PALETTE }),
    ).toBe("#000fff");
    expect(resolveColor({ color: "teal", idx: 0, palette: PALETTE })).toBe(
      NAMED_COLORS["teal"],
    );
  });

  it("falls back to palette cycling for unknown names", () => {
    expect(
      resolveColor({ color: "not-a-color", idx: 2, palette: PALETTE }),
    ).toBe("#333333");
  });
});
