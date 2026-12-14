import { cleanup } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ChartValueChangeEvent, EchartTooltipParams } from "../src";

import { ComboChart } from "../src";
import {
  callOption,
  callTooltipFormatter,
  callTooltipValueFormatter,
  clickItem,
  describeTooltip,
  mountChart,
  readOption,
  seriesSummary,
} from "./harness";

vi.setConfig({ testTimeout: 15_000 });

interface Row extends Record<string, unknown> {
  margin: number;
  month: string;
  returns: number;
  sales: number;
}

const DATA: Row[] = [
  { margin: 18, month: "Jan", returns: 12, sales: 120 },
  { margin: 22, month: "Feb", returns: 18, sales: 180 },
  { margin: 19, month: "Mar", returns: 15, sales: 150 },
];

const isObject = (value: unknown): boolean =>
  typeof value === "object" && value !== null;

describe("combo chart layers", () => {
  afterEach(cleanup);

  it("draws bar layers as bars and line layers as lines over one x axis", async () => {
    const chart = await mountChart(() => (
      <ComboChart
        data={DATA}
        x="month"
        layers={[
          { type: "bar", y: ["sales", "returns"] },
          { type: "line", y: "margin" },
        ]}
      />
    ));

    expect(seriesSummary(chart.instance)).toStrictEqual([
      { data: [120, 180, 150], name: "sales", type: "bar" },
      { data: [12, 18, 15], name: "returns", type: "bar" },
      { data: [18, 22, 19], name: "margin", type: "line" },
    ]);
    expect(readOption(chart.instance, ["xAxis", 0, "data"])).toStrictEqual([
      "Jan",
      "Feb",
      "Mar",
    ]);
    // One shared value axis unless a layer asks for the right one
    expect(readOption(chart.instance, ["series", 2, "yAxisIndex"])).not.toBe(1);
  });

  it("puts a layer on a second value axis when it asks for the right axis", async () => {
    const chart = await mountChart(() => (
      <ComboChart
        data={DATA}
        x="month"
        layers={[
          { type: "bar", y: "sales" },
          { axis: "right", type: "line", y: "margin" },
        ]}
      />
    ));

    expect({
      axes: [
        readOption(chart.instance, ["yAxis", 0, "type"]),
        readOption(chart.instance, ["yAxis", 1, "type"]),
      ],
      barAxis: readOption(chart.instance, ["series", 0, "yAxisIndex"]),
      lineAxis: readOption(chart.instance, ["series", 1, "yAxisIndex"]),
    }).toStrictEqual({ axes: ["value", "value"], barAxis: 0, lineAxis: 1 });
  });

  it("fills an area layer and leaves a line layer unfilled", async () => {
    const chart = await mountChart(() => (
      <ComboChart
        data={DATA}
        x="month"
        layers={[
          { type: "bar", y: "sales" },
          { type: "area", y: "returns" },
          { type: "line", y: "margin" },
        ]}
      />
    ));

    expect(
      seriesSummary(chart.instance).map((series) => series.type),
    ).toStrictEqual(["bar", "line", "line"]);
    expect({
      area: isObject(readOption(chart.instance, ["series", 1, "areaStyle"])),
      line: isObject(readOption(chart.instance, ["series", 2, "areaStyle"])),
    }).toStrictEqual({ area: true, line: false });
  });

  it("colors each layer's series with the layer's colors", async () => {
    const chart = await mountChart(() => (
      <ComboChart
        data={DATA}
        x="month"
        layers={[
          { colors: ["#112233"], type: "bar", y: "sales" },
          { colors: ["#445566"], type: "line", y: "margin" },
        ]}
      />
    ));

    expect({
      // A bar carries its color on each data item, next to its opacity
      bar: readOption(chart.instance, [
        "series",
        0,
        "data",
        0,
        "itemStyle",
        "color",
      ]),
      line: readOption(chart.instance, ["series", 1, "lineStyle", "color"]),
    }).toStrictEqual({ bar: "#112233", line: "#445566" });
  });
});

describe("combo chart tidy layers", () => {
  afterEach(cleanup);

  const TIDY = [
    { amount: 10, metric: "Sales", month: "Jan", target: 12 },
    { amount: 4, metric: "Returns", month: "Jan", target: 12 },
    { amount: 20, metric: "Sales", month: "Feb", target: 22 },
    { amount: 6, metric: "Returns", month: "Feb", target: 22 },
  ];

  it("splits a layer into one series per value of its color field", async () => {
    const onValueChange =
      vi.fn<
        (
          event: ChartValueChangeEvent<(typeof TIDY)[number]> | undefined,
        ) => void
      >();
    const chart = await mountChart(() => (
      <ComboChart
        data={TIDY}
        x="month"
        layers={[
          { color: "metric", type: "bar", y: "amount" },
          { type: "line", y: "target" },
        ]}
        onValueChange={onValueChange}
      />
    ));

    expect(seriesSummary(chart.instance)).toStrictEqual([
      { data: [10, 20], name: "Sales", type: "bar" },
      { data: [4, 6], name: "Returns", type: "bar" },
      { data: [12, 22], name: "target", type: "line" },
    ]);

    // Series 1 is "Returns"; its second bar is the fourth source row
    await clickItem(chart, 1, 1);
    await vi.waitFor(() => {
      expect(onValueChange).toHaveBeenLastCalledWith({
        dataIndex: 3,
        mark: "bar",
        row: TIDY[3],
        series: "Returns",
      });
    });
  });
});

describe("combo chart tooltip", () => {
  afterEach(cleanup);

  it("formats each layer's tooltip values with that layer's valueFormatter", async () => {
    const chart = await mountChart(() => (
      <ComboChart
        data={DATA}
        x="month"
        layers={[
          { type: "bar", valueFormatter: (value) => `$${value}`, y: "sales" },
          { type: "line", y: "margin" },
        ]}
      />
    ));
    const format = (seriesIndex: number): unknown =>
      callOption(
        chart.instance,
        ["series", seriesIndex, "tooltip", "valueFormatter"],
        [1200],
      );

    expect({
      bar: format(0),
      // The line layer has no formatter of its own, so the chart's applies
      chart: callTooltipValueFormatter(chart.instance, 1200),
      line: format(1),
    }).toStrictEqual({ bar: "$1200", chart: "1,200", line: undefined });
  });

  it("hands the tooltip params to tooltipFormatter and uses its result", async () => {
    const tooltipFormatter =
      vi.fn<(params: EchartTooltipParams) => string>(describeTooltip);
    const chart = await mountChart(() => (
      <ComboChart
        data={DATA}
        x="month"
        layers={[
          { type: "bar", y: "sales" },
          { type: "line", y: "margin" },
        ]}
        tooltipFormatter={tooltipFormatter}
      />
    ));
    const params = [
      { dataIndex: 0, name: "Jan", seriesName: "sales" },
      { dataIndex: 0, name: "Jan", seriesName: "margin" },
    ];

    expect(callTooltipFormatter(chart.instance, params)).toBe(
      "sales@Jan,margin@Jan",
    );
    expect(tooltipFormatter.mock.lastCall?.[0]).toBe(params);
  });
});

describe("combo chart selection", () => {
  afterEach(cleanup);

  it("reports the mark of the layer that was clicked", async () => {
    const onValueChange =
      vi.fn<(event: ChartValueChangeEvent<Row> | undefined) => void>();
    const chart = await mountChart(() => (
      <ComboChart
        data={DATA}
        x="month"
        layers={[
          { type: "bar", y: "sales" },
          { type: "area", y: "returns" },
          { type: "line", y: "margin" },
        ]}
        onValueChange={onValueChange}
      />
    ));
    await clickItem(chart, 0, 1);
    await vi.waitFor(() => {
      expect(onValueChange).toHaveBeenLastCalledWith({
        dataIndex: 1,
        mark: "bar",
        row: DATA[1],
        series: "sales",
      });
    });
    await clickItem(chart, 2, 2);
    await vi.waitFor(() => {
      expect(onValueChange).toHaveBeenLastCalledWith({
        dataIndex: 2,
        mark: "line",
        row: DATA[2],
        series: "margin",
      });
    });
    await clickItem(chart, 1, 0);
    await vi.waitFor(() => {
      expect(onValueChange).toHaveBeenLastCalledWith({
        dataIndex: 0,
        mark: "area",
        row: DATA[0],
        series: "returns",
      });
    });
  });
});
