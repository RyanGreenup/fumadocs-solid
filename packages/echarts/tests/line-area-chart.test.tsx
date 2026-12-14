import { cleanup } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ChartValueChangeEvent, EchartTooltipParams } from "../src";
import type { MountedChart } from "./harness";

import { AreaChart, LineChart } from "../src";
import { definedProps } from "../src/helpers/defined-props";
import {
  callTooltipFormatter,
  callTooltipValueFormatter,
  clickItem,
  describeTooltip,
  isOptionObject,
  mountChart,
  readOption,
  seriesSummary,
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

const WIDE_SERIES = [
  { data: [10, 20, 15], name: "sales", type: "line" },
  { data: [4, 6, 5], name: "returns", type: "line" },
];

const TIDY_SERIES = [
  { data: [10, 20], name: "Sales", type: "line" },
  { data: [4, 6], name: "Returns", type: "line" },
];

const stacks = (chart: MountedChart): unknown[] =>
  [0, 1].map((index) => readOption(chart.instance, ["series", index, "stack"]));

describe("line chart", () => {
  afterEach(cleanup);

  it("draws one line series per measure for wide data, without a fill", async () => {
    const chart = await mountChart(() => (
      <LineChart data={DATA} x="month" y={["sales", "returns"]} />
    ));

    expect(seriesSummary(chart.instance)).toStrictEqual(WIDE_SERIES);
    expect(
      isOptionObject(readOption(chart.instance, ["series", 0, "areaStyle"])),
    ).toBe(false);
  });

  it("pivots tidy data into one line series per color value", async () => {
    const chart = await mountChart(() => (
      <LineChart data={TIDY_DATA} x="month" y="amount" color="metric" />
    ));

    expect(seriesSummary(chart.instance)).toStrictEqual(TIDY_SERIES);
  });

  it("redraws when the data changes", async () => {
    const [data, setData] = createSignal(DATA);
    const chart = await mountChart(() => (
      <LineChart data={data()} x="month" y="sales" />
    ));
    setData(DATA.slice(1));
    await vi.waitFor(() => {
      expect(seriesSummary(chart.instance)).toStrictEqual([
        { data: [20, 15], name: "sales", type: "line" },
      ]);
    });
  });

  it("formats tooltip values with valueFormatter", async () => {
    const chart = await mountChart(() => (
      <LineChart
        data={DATA}
        x="month"
        y="sales"
        valueFormatter={(value) => `${value} units`}
      />
    ));

    expect(callTooltipValueFormatter(chart.instance, 20)).toBe("20 units");
  });

  it("hands the tooltip params to tooltipFormatter and uses its result", async () => {
    const tooltipFormatter =
      vi.fn<(params: EchartTooltipParams) => string>(describeTooltip);
    const chart = await mountChart(() => (
      <LineChart
        data={DATA}
        x="month"
        y="sales"
        tooltipFormatter={tooltipFormatter}
      />
    ));
    const params = [{ dataIndex: 0, name: "Jan", seriesName: "sales" }];

    expect(callTooltipFormatter(chart.instance, params)).toBe("sales@Jan");
    expect(tooltipFormatter.mock.lastCall?.[0]).toBe(params);
  });

  it("reports the clicked point with its source row", async () => {
    const onValueChange =
      vi.fn<(event: ChartValueChangeEvent<Row> | undefined) => void>();
    const chart = await mountChart(() => (
      <LineChart
        data={DATA}
        x="month"
        y={["sales", "returns"]}
        onValueChange={onValueChange}
      />
    ));
    await clickItem(chart, 1, 2);
    await vi.waitFor(() => {
      expect(onValueChange).toHaveBeenCalledWith({
        dataIndex: 2,
        mark: "line",
        row: DATA[2],
        series: "returns",
      });
    });
  });

  it("reports the source row of tidy data, not the pivoted one", async () => {
    const onValueChange =
      vi.fn<
        (
          event: ChartValueChangeEvent<(typeof TIDY_DATA)[number]> | undefined,
        ) => void
      >();
    const chart = await mountChart(() => (
      <LineChart
        data={TIDY_DATA}
        x="month"
        y="amount"
        color="metric"
        onValueChange={onValueChange}
      />
    ));
    // Series 1 is "Returns"; its second point is the Feb row
    await clickItem(chart, 1, 1);
    await vi.waitFor(() => {
      expect(onValueChange).toHaveBeenCalledWith({
        dataIndex: 3,
        mark: "line",
        row: TIDY_DATA[3],
        series: "Returns",
      });
    });
  });
});

describe("area chart", () => {
  afterEach(cleanup);

  it("draws one filled line series per measure for wide data", async () => {
    const chart = await mountChart(() => (
      <AreaChart data={DATA} x="month" y={["sales", "returns"]} />
    ));

    expect(seriesSummary(chart.instance)).toStrictEqual(WIDE_SERIES);
    expect(
      isOptionObject(readOption(chart.instance, ["series", 0, "areaStyle"])),
    ).toBe(true);
  });

  it("pivots tidy data into one series per color value", async () => {
    const chart = await mountChart(() => (
      <AreaChart data={TIDY_DATA} x="month" y="amount" color="metric" />
    ));

    expect(seriesSummary(chart.instance)).toStrictEqual(TIDY_SERIES);
  });

  it("stacks the series only when asked to", async () => {
    const [stack, setStack] = createSignal<"normal" | undefined>();
    const chart = await mountChart(() => (
      <AreaChart
        data={DATA}
        x="month"
        y={["sales", "returns"]}
        {...definedProps({ stack: stack() })}
      />
    ));

    expect(stacks(chart)).toStrictEqual([undefined, undefined]);

    setStack("normal");
    await vi.waitFor(() => {
      const [first, second] = stacks(chart);

      expect(first).toBeTypeOf("string");
      expect(second).toBe(first);
    });
  });

  it("redraws when the data changes", async () => {
    const [data, setData] = createSignal(DATA);
    const chart = await mountChart(() => (
      <AreaChart data={data()} x="month" y="sales" />
    ));
    setData([{ month: "Apr", returns: 2, sales: 42 }]);
    await vi.waitFor(() => {
      expect(seriesSummary(chart.instance)).toStrictEqual([
        { data: [42], name: "sales", type: "line" },
      ]);
    });
  });

  it("formats tooltip values with valueFormatter", async () => {
    const chart = await mountChart(() => (
      <AreaChart
        data={DATA}
        x="month"
        y="sales"
        valueFormatter={(value) => `${value} units`}
      />
    ));

    expect(callTooltipValueFormatter(chart.instance, 20)).toBe("20 units");
  });

  it("prefers tooltipFormatter over valueFormatter", async () => {
    const tooltipFormatter =
      vi.fn<(params: EchartTooltipParams) => string>(describeTooltip);
    const chart = await mountChart(() => (
      <AreaChart
        data={DATA}
        x="month"
        y="sales"
        tooltipFormatter={tooltipFormatter}
        valueFormatter={(value) => `${value} units`}
      />
    ));
    const params = [{ dataIndex: 2, name: "Mar", seriesName: "sales" }];

    expect(callTooltipFormatter(chart.instance, params)).toBe("sales@Mar");
    expect(tooltipFormatter.mock.lastCall?.[0]).toBe(params);
  });

  it("reports the clicked point with its source row", async () => {
    const onValueChange =
      vi.fn<(event: ChartValueChangeEvent<Row> | undefined) => void>();
    const chart = await mountChart(() => (
      <AreaChart
        data={DATA}
        x="month"
        y="sales"
        onValueChange={onValueChange}
      />
    ));
    await clickItem(chart, 0, 1);
    await vi.waitFor(() => {
      expect(onValueChange).toHaveBeenCalledWith({
        dataIndex: 1,
        mark: "area",
        row: DATA[1],
        series: "sales",
      });
    });
  });

  it("calls a handler that is attached after the chart mounted", async () => {
    const onValueChange =
      vi.fn<(event: ChartValueChangeEvent<Row> | undefined) => void>();
    const [handler, setHandler] = createSignal<typeof onValueChange>();
    const chart = await mountChart(() => (
      <AreaChart
        data={DATA}
        x="month"
        y="sales"
        {...definedProps({ onValueChange: handler() })}
      />
    ));
    setHandler(() => onValueChange);
    await clickItem(chart, 0, 0);
    await vi.waitFor(() => {
      expect(onValueChange).toHaveBeenCalledWith({
        dataIndex: 0,
        mark: "area",
        row: DATA[0],
        series: "sales",
      });
    });
  });
});
