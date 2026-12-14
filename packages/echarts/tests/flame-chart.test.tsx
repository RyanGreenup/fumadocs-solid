import { cleanup } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import type { FlameBarEvent, LevelItem } from "../src";

import { FlameChart, FlameGraphDataContainer, foldedToFrame } from "../src";
import { mountChart, readOption, settled } from "./harness";

vi.setConfig({ testTimeout: 15_000 });

const DATA = new FlameGraphDataContainer(
  foldedToFrame({ baseline: "a;b 3\na;c 2\nd 1" }),
);

const rootOf = (data: FlameGraphDataContainer): LevelItem => {
  const root = data.getRoot();
  if (root === undefined) {
    throw new Error("The profile has no root");
  }
  return root;
};

const ROOT = rootOf(DATA);

const dataNames = (
  chart: Awaited<ReturnType<typeof mountChart>>,
): unknown[] => {
  const data = readOption(chart.instance, ["series", 0, "data"]);
  return Array.isArray(data)
    ? data.map((item: unknown) =>
        readOption(chart.instance, [
          "series",
          0,
          "data",
          data.indexOf(item),
          "name",
        ]),
      )
    : [];
};

describe("flame chart", () => {
  afterEach(cleanup);

  it("draws one custom series item per visible bar", async () => {
    const chart = await mountChart(() => (
      <FlameChart data={DATA} root={ROOT} totalViewTicks={ROOT.value} />
    ));

    await vi.waitFor(() => {
      expect(dataNames(chart)).toStrictEqual([
        "children:0",
        "children:1",
        "children:2",
        "children:3",
        "children:4",
      ]);
    });

    expect(readOption(chart.instance, ["series", 0, "type"])).toBe("custom");
  });

  it("is as tall as the tree is deep", async () => {
    const chart = await mountChart(() => (
      <FlameChart data={DATA} root={ROOT} totalViewTicks={ROOT.value} />
    ));
    const frame = chart.host.closest<HTMLElement>(".rs-flame-chart");

    await vi.waitFor(() => {
      expect(frame?.style.height).toBe("66px");
    });
  });

  it("reports the bar that was clicked and where", async () => {
    const onBarClick = vi.fn<(event: FlameBarEvent) => void>();
    const chart = await mountChart(() => (
      <FlameChart
        data={DATA}
        root={ROOT}
        totalViewTicks={ROOT.value}
        onBarClick={onBarClick}
      />
    ));
    await vi.waitFor(() => {
      expect(dataNames(chart)).toHaveLength(5);
    });
    await settled(chart.instance);

    // "d" is the last sixth of the second row of a 400 pixel wide chart
    await userEvent.click(chart.host, { position: { x: 366, y: 33 } });

    await vi.waitFor(() => {
      expect(onBarClick).toHaveBeenCalledOnce();
    });

    expect(onBarClick.mock.lastCall?.[0]).toMatchObject({ label: "d" });
    expect(onBarClick.mock.lastCall?.[0].item.value).toBe(1);
  });

  it("reports a click that hit no bar", async () => {
    const onBackgroundClick = vi.fn<() => void>();
    const chart = await mountChart(() => (
      <FlameChart
        data={DATA}
        root={ROOT}
        totalViewTicks={ROOT.value}
        onBackgroundClick={onBackgroundClick}
      />
    ));
    await vi.waitFor(() => {
      expect(dataNames(chart)).toHaveLength(5);
    });
    await settled(chart.instance);

    // Below "d", where the third row has no bar
    await userEvent.click(chart.host, { position: { x: 366, y: 55 } });

    await vi.waitFor(() => {
      expect(onBackgroundClick).toHaveBeenCalledOnce();
    });
  });

  it("draws only the bars inside the zoomed range", async () => {
    const chart = await mountChart(() => (
      <FlameChart
        data={DATA}
        root={ROOT}
        totalViewTicks={ROOT.value}
        rangeMin={0.5}
        rangeMax={1}
      />
    ));

    await vi.waitFor(() => {
      expect(dataNames(chart)).toStrictEqual([
        "children:0",
        "children:1",
        "children:3",
        "children:4",
      ]);
    });
  });
});
