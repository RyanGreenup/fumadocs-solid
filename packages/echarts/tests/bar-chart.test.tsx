import { cleanup } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ChartValueChangeEvent, EchartTooltipParams } from "../src";

import { BarChart } from "../src";
import { definedProps } from "../src/helpers/defined-props";
import {
  callTooltipFormatter,
  callTooltipValueFormatter,
  clickItem,
  describeTooltip,
  mountChart,
  readOption,
  seriesSummary,
  tooltipItems,
} from "./harness";

vi.setConfig({ testTimeout: 15_000 });

interface Row extends Record<string, unknown> {
  month: string;
  returns: number;
  sales: number;
}

const DATA: Row[] = [
  { month: "Jan", returns: 4, sales: 10 },
  { month: "Feb", returns: 6, sales: 20 },
  { month: "Mar", returns: 5, sales: 15 },
];

const TIDY_DATA = [
  { amount: 10, metric: "Sales", month: "Jan" },
  { amount: 4, metric: "Returns", month: "Jan" },
  { amount: 20, metric: "Sales", month: "Feb" },
  { amount: 6, metric: "Returns", month: "Feb" },
];

describe("bar chart series", () => {
  afterEach(cleanup);

  it("draws one bar series per measure for wide data", async () => {
    const chart = await mountChart(() => (
      <BarChart data={DATA} x="month" y={["sales", "returns"]} />
    ));

    expect(seriesSummary(chart.instance)).toStrictEqual([
      { data: [10, 20, 15], name: "sales", type: "bar" },
      { data: [4, 6, 5], name: "returns", type: "bar" },
    ]);
    expect(readOption(chart.instance, ["xAxis", 0, "data"])).toStrictEqual([
      "Jan",
      "Feb",
      "Mar",
    ]);
  });

  it("pivots tidy data into one bar series per color value", async () => {
    const chart = await mountChart(() => (
      <BarChart data={TIDY_DATA} x="month" y="amount" color="metric" />
    ));

    expect(seriesSummary(chart.instance)).toStrictEqual([
      { data: [10, 20], name: "Sales", type: "bar" },
      { data: [4, 6], name: "Returns", type: "bar" },
    ]);
  });

  it("stacks the series and lays them out horizontally on request", async () => {
    const chart = await mountChart(() => (
      <BarChart data={DATA} x={["sales", "returns"]} y="month" stack />
    ));

    expect({
      stacks: [
        readOption(chart.instance, ["series", 0, "stack"]),
        readOption(chart.instance, ["series", 1, "stack"]),
      ],
      xAxis: readOption(chart.instance, ["xAxis", 0, "type"]),
      yAxis: readOption(chart.instance, ["yAxis", 0, "type"]),
    }).toStrictEqual({
      stacks: ["stack", "stack"],
      xAxis: "value",
      yAxis: "category",
    });
  });

  it("redraws when the data changes", async () => {
    const [data, setData] = createSignal(DATA);
    const chart = await mountChart(() => (
      <BarChart data={data()} x="month" y="sales" />
    ));
    setData([...DATA, { month: "Apr", returns: 1, sales: 30 }]);
    await vi.waitFor(() => {
      expect(seriesSummary(chart.instance)).toStrictEqual([
        { data: [10, 20, 15, 30], name: "sales", type: "bar" },
      ]);
    });
  });
});

describe("bar chart tooltip", () => {
  afterEach(cleanup);

  it("formats tooltip values with valueFormatter", async () => {
    const chart = await mountChart(() => (
      <BarChart
        data={DATA}
        x="month"
        y="sales"
        valueFormatter={(value) => `$${value}`}
      />
    ));

    expect(callTooltipValueFormatter(chart.instance, 1234.5)).toBe("$1234.5");
  });

  it("groups thousands in tooltip values by default", async () => {
    const chart = await mountChart(() => (
      <BarChart data={DATA} x="month" y="sales" />
    ));

    expect(callTooltipValueFormatter(chart.instance, 359_737.7301)).toBe(
      "359,737.73",
    );
  });

  it("hands the tooltip params to tooltipFormatter and uses its result", async () => {
    const tooltipFormatter =
      vi.fn<(params: EchartTooltipParams) => string>(describeTooltip);
    const chart = await mountChart(() => (
      <BarChart
        data={DATA}
        x="month"
        y="sales"
        tooltipFormatter={tooltipFormatter}
      />
    ));
    const params = [{ dataIndex: 1, name: "Feb", seriesName: "sales" }];

    expect(callTooltipFormatter(chart.instance, params)).toBe("sales@Feb");
    expect(tooltipFormatter.mock.lastCall?.[0]).toBe(params);
  });

  it("runs tooltipFormatter when ECharts shows the tooltip", async () => {
    const tooltipFormatter = vi.fn<(params: EchartTooltipParams) => string>(
      () => "custom tooltip text",
    );
    const chart = await mountChart(() => (
      <BarChart
        data={DATA}
        x="month"
        y="sales"
        tooltipFormatter={tooltipFormatter}
      />
    ));
    chart.instance.dispatchAction({
      dataIndex: 1,
      seriesIndex: 0,
      type: "showTip",
    });
    await vi.waitFor(() => {
      expect(chart.host.textContent).toContain("custom tooltip text");
    });
    const [first] = tooltipItems(tooltipFormatter.mock.lastCall?.[0]);

    expect({ name: first?.name, seriesName: first?.seriesName }).toStrictEqual({
      name: "Feb",
      seriesName: "sales",
    });
  });

  it("renders a custom tooltip component and replaces it on the next update", async () => {
    const chart = await mountChart(() => (
      <BarChart
        data={DATA}
        x="month"
        y="sales"
        customTooltip={(props) => (
          <output aria-label="tooltip">
            {props.label}: {props.payload[0]?.category}=
            {props.payload[0]?.value} returns{" "}
            {String(props.payload[0]?.payload["returns"])}
          </output>
        )}
      />
    ));
    const tooltips = (): string[] =>
      [...chart.host.querySelectorAll('[aria-label="tooltip"]')].map(
        (node) => node.textContent,
      );
    chart.instance.dispatchAction({
      dataIndex: 0,
      seriesIndex: 0,
      type: "showTip",
    });
    await vi.waitFor(() => {
      expect(tooltips()).toStrictEqual(["Jan: sales=10 returns 4"]);
    });
    chart.instance.dispatchAction({
      dataIndex: 2,
      seriesIndex: 0,
      type: "showTip",
    });
    await vi.waitFor(() => {
      expect(tooltips()).toStrictEqual(["Mar: sales=15 returns 5"]);
    });
  });
});

describe("bar chart selection", () => {
  afterEach(cleanup);

  it("reports the clicked bar, then clears on a second click", async () => {
    const onValueChange =
      vi.fn<(event: ChartValueChangeEvent<Row> | undefined) => void>();
    const chart = await mountChart(() => (
      <BarChart
        data={DATA}
        x="month"
        y={["sales", "returns"]}
        onValueChange={onValueChange}
      />
    ));
    await clickItem(chart, 0, 1);
    await vi.waitFor(() => {
      expect(onValueChange).toHaveBeenCalledOnce();
    });

    expect(onValueChange).toHaveBeenLastCalledWith({
      dataIndex: 1,
      mark: "bar",
      row: DATA[1],
      series: "sales",
    });

    // The other series dims while one bar is selected
    await vi.waitFor(() => {
      expect(
        readOption(chart.instance, [
          "series",
          1,
          "data",
          1,
          "itemStyle",
          "opacity",
        ]),
      ).toBeLessThan(1);
    });

    await clickItem(chart, 0, 1);
    await vi.waitFor(() => {
      expect(onValueChange).toHaveBeenCalledTimes(2);
    });

    expect(onValueChange.mock.lastCall).toStrictEqual([undefined]);
  });

  it("calls a handler that is attached after the chart mounted", async () => {
    const onValueChange =
      vi.fn<(event: ChartValueChangeEvent<Row> | undefined) => void>();
    const [handler, setHandler] = createSignal<typeof onValueChange>();
    const chart = await mountChart(() => (
      <BarChart
        data={DATA}
        x="month"
        y="sales"
        {...definedProps({ onValueChange: handler() })}
      />
    ));
    setHandler(() => onValueChange);
    await clickItem(chart, 0, 2);
    await vi.waitFor(() => {
      expect(onValueChange).toHaveBeenCalledWith({
        dataIndex: 2,
        mark: "bar",
        row: DATA[2],
        series: "sales",
      });
    });
  });
});
