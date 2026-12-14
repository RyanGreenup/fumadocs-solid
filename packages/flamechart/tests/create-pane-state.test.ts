import type { LevelItem } from "@ryangreenup/echarts";

import { FlameGraphDataContainer, foldedToFrame } from "@ryangreenup/echarts";
import { createRoot, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import { createPaneState } from "../src/create-pane-state";

vi.setConfig({ testTimeout: 5000 });

// "x" is called from "a" with 2 and from "b" with 3
const DATA = new FlameGraphDataContainer(
  foldedToFrame({ baseline: "a;x 2\nb;x 3" }),
);

// The caller "b" of "x", which passes 3 of the 5 down to "x"
const secondCaller = (): LevelItem => {
  const caller = DATA.getSandwichLevels("x").callers[1]?.[1];
  if (caller === undefined) {
    throw new Error("The sandwich has no second caller");
  }
  return caller;
};

describe("pane state", () => {
  it("zooms only the sandwich tree whose bar is focused", () => {
    const { dispose, pane } = createRoot((disposeRoot) => ({
      dispose: disposeRoot,
      pane: createPaneState({
        data: () => DATA,
        isCollapsingDisabled: () => false,
        sandwichItem: () => "x",
      }),
    }));
    const caller = secondCaller();

    pane.focus({
      direction: "parents",
      item: caller,
      label: "b",
      totalViewTicks: 5,
      x: 0,
      y: 0,
    });
    flush();

    expect(pane.zoom("parents")).toStrictEqual({
      focusedLevel: caller.level,
      max: 1,
      min: 0.4,
    });
    expect(pane.zoom("children")).toStrictEqual({
      focusedLevel: undefined,
      max: 1,
      min: 0,
    });

    dispose();
  });
});
