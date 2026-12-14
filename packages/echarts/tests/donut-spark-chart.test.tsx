import type { JSX } from "@solidjs/web";

import { cleanup, render, screen } from "@solidjs/testing-library";
import { createSignal, Errored } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import type {
  ChartValueChangeEvent,
  EchartTooltipParams,
  SparkChartProps,
} from "../src";

import {
  Chart,
  DonutChart,
  SparkAreaChart,
  SparkBarChart,
  SparkLineChart,
} from "../src";
import {
  callTooltipFormatter,
  callTooltipValueFormatter,
  clickItem,
  isOptionObject,
  itemCenter,
  mountChart,
  readOption,
  readPath,
  seriesSummary,
} from "./harness";

vi.setConfig({ testTimeout: 15_000 });

interface Channel extends Record<string, unknown> {
  channel: string;
  visits: number;
}

const CHANNELS: Channel[] = [
  { channel: "Organic", visits: 420 },
  { channel: "Referral", visits: 180 },
  { channel: "Social", visits: 140 },
];

interface Month extends Record<string, unknown> {
  month: string;
  returns: number;
  sales: number;
}

const MONTHLY: Month[] = [
  { month: "Jan", returns: 4, sales: 10 },
  { month: "Feb", returns: 6, sales: 20 },
  { month: "Mar", returns: 5, sales: 15 },
];

const slices = (chart: Awaited<ReturnType<typeof mountChart>>): unknown[] => {
  const data = readOption(chart.instance, ["series", 0, "data"]);
  return Array.isArray(data)
    ? data.map((item: unknown) => ({
        name: readPath(item, ["name"]),
        value: readPath(item, ["value"]),
      }))
    : [];
};

const innerRadius = (chart: Awaited<ReturnType<typeof mountChart>>): unknown =>
  readOption(chart.instance, ["series", 0, "radius", 0]);

describe("donut chart", () => {
  afterEach(cleanup);

  it("draws one pie slice per row from the color and size fields", async () => {
    const chart = await mountChart(() => (
      <DonutChart data={CHANNELS} color="channel" size="visits" />
    ));

    expect(readOption(chart.instance, ["series", 0, "type"])).toBe("pie");
    expect(slices(chart)).toStrictEqual([
      { name: "Organic", value: 420 },
      { name: "Referral", value: 180 },
      { name: "Social", value: 140 },
    ]);
  });

  it("leaves a hole for a donut and none for a pie", async () => {
    const donut = await mountChart(() => (
      <DonutChart data={CHANNELS} color="channel" size="visits" />
    ));
    const pie = await mountChart(() => (
      <DonutChart data={CHANNELS} color="channel" size="visits" variant="pie" />
    ));

    expect(innerRadius(pie)).toBe("0%");
    expect(innerRadius(donut)).not.toBe("0%");

    // The middle of a donut is empty: its first slice starts away from the centre
    const [x, y] = itemCenter(donut.instance, 0, 0);

    expect(Math.hypot(x - 200, y - 150)).toBeGreaterThan(20);
  });

  it("redraws when the data changes", async () => {
    const [data, setData] = createSignal(CHANNELS);
    const chart = await mountChart(() => (
      <DonutChart data={data()} color="channel" size="visits" />
    ));
    setData(CHANNELS.slice(0, 2));
    await vi.waitFor(() => {
      expect(slices(chart)).toStrictEqual([
        { name: "Organic", value: 420 },
        { name: "Referral", value: 180 },
      ]);
    });
  });

  it("reports the clicked slice, then clears on a second click", async () => {
    const onValueChange =
      vi.fn<(event: ChartValueChangeEvent<Channel> | undefined) => void>();
    const chart = await mountChart(() => (
      <DonutChart
        data={CHANNELS}
        color="channel"
        size="visits"
        variant="pie"
        onValueChange={onValueChange}
      />
    ));
    await clickItem(chart, 0, 1);
    await vi.waitFor(() => {
      expect(onValueChange).toHaveBeenCalledOnce();
    });

    expect(onValueChange).toHaveBeenLastCalledWith({
      dataIndex: 1,
      mark: "pie",
      row: CHANNELS[1],
      series: "Referral",
    });

    await clickItem(chart, 0, 1);
    await vi.waitFor(() => {
      expect(onValueChange).toHaveBeenCalledTimes(2);
    });

    expect(onValueChange.mock.lastCall).toStrictEqual([undefined]);
  });

  it("formats the tooltip with valueFormatter", async () => {
    const chart = await mountChart(() => (
      <DonutChart
        data={CHANNELS}
        color="channel"
        size="visits"
        valueFormatter={(value) => `${value} visits`}
      />
    ));
    const text = String(
      callTooltipFormatter(chart.instance, {
        color: "#000000",
        dataIndex: 0,
        name: "Organic",
        value: 420,
      }),
    );

    expect(text).toContain("Organic");
    expect(text).toContain("420 visits");
  });
});

interface SparkCase {
  Spark: (props: SparkChartProps<Month>) => JSX.Element;
  filled: boolean;
  name: string;
  type: "bar" | "line";
}

describe("spark charts", () => {
  afterEach(cleanup);

  it.each<SparkCase>([
    {
      Spark: SparkAreaChart,
      filled: true,
      name: "SparkAreaChart",
      type: "line",
    },
    {
      Spark: SparkLineChart,
      filled: false,
      name: "SparkLineChart",
      type: "line",
    },
    { Spark: SparkBarChart, filled: false, name: "SparkBarChart", type: "bar" },
  ])("$name draws a bare $type series", async (row) => {
    const chart = await mountChart(() => (
      <row.Spark data={MONTHLY} x="month" y="sales" />
    ));

    expect(seriesSummary(chart.instance)).toStrictEqual([
      { data: [10, 20, 15], name: "sales", type: row.type },
    ]);
    expect({
      filled: isOptionObject(
        readOption(chart.instance, ["series", 0, "areaStyle"]),
      ),
      // A sparkline has no visible axes
      xAxisShown: readOption(chart.instance, ["xAxis", 0, "show"]),
      yAxisShown: readOption(chart.instance, ["yAxis", 0, "show"]),
    }).toStrictEqual({
      filled: row.filled,
      xAxisShown: false,
      yAxisShown: false,
    });
  });

  it("redraws when the data changes", async () => {
    const [data, setData] = createSignal(MONTHLY);
    const chart = await mountChart(() => (
      <SparkLineChart data={data()} x="month" y="sales" />
    ));
    setData(MONTHLY.slice(0, 2));
    await vi.waitFor(() => {
      expect(seriesSummary(chart.instance)).toStrictEqual([
        { data: [10, 20], name: "sales", type: "line" },
      ]);
    });
  });

  it("hands the tooltip params to tooltipFormatter and uses its result", async () => {
    const tooltipFormatter = vi.fn<(params: EchartTooltipParams) => string>(
      () => "spark tooltip",
    );
    const chart = await mountChart(() => (
      <SparkBarChart
        data={MONTHLY}
        x="month"
        y="sales"
        tooltipFormatter={tooltipFormatter}
      />
    ));
    const params = [{ dataIndex: 1, name: "Feb", seriesName: "sales" }];

    expect(callTooltipFormatter(chart.instance, params)).toBe("spark tooltip");
    expect(tooltipFormatter.mock.lastCall?.[0]).toBe(params);
  });

  it("formats tooltip values with valueFormatter", async () => {
    const chart = await mountChart(() => (
      <SparkLineChart
        data={MONTHLY}
        x="month"
        y="sales"
        valueFormatter={(value) => `${value} sold`}
      />
    ));

    expect(callTooltipValueFormatter(chart.instance, 20)).toBe("20 sold");
  });

  it("reports the clicked bar with its source row", async () => {
    const onValueChange =
      vi.fn<(event: ChartValueChangeEvent<Month> | undefined) => void>();
    const chart = await mountChart(() => (
      <SparkBarChart
        data={MONTHLY}
        x="month"
        y="sales"
        onValueChange={onValueChange}
      />
    ));
    await clickItem(chart, 0, 1);
    await vi.waitFor(() => {
      expect(onValueChange).toHaveBeenCalledWith({
        dataIndex: 1,
        mark: "bar",
        row: MONTHLY[1],
        series: "sales",
      });
    });
  });
});

describe("chart", () => {
  afterEach(cleanup);

  it.each<["area" | "bar" | "line", string]>([
    ["bar", "bar"],
    ["line", "line"],
    ["area", "line"],
  ])("draws a %s chart from the type prop", async (type, seriesType) => {
    const chart = await mountChart(() => (
      <Chart type={type} data={MONTHLY} x="month" y="sales" />
    ));

    expect(seriesSummary(chart.instance)).toStrictEqual([
      { data: [10, 20, 15], name: "sales", type: seriesType },
    ]);
  });

  it.each<["spark-area" | "spark-bar" | "spark-line", string]>([
    ["spark-bar", "bar"],
    ["spark-line", "line"],
    ["spark-area", "line"],
  ])("draws a %s chart from the type prop", async (type, seriesType) => {
    const chart = await mountChart(() => (
      <Chart type={type} data={MONTHLY} x="month" y="sales" />
    ));

    expect(seriesSummary(chart.instance)).toStrictEqual([
      { data: [10, 20, 15], name: "sales", type: seriesType },
    ]);
  });

  it("draws donut, pie and combo charts from the type prop", async () => {
    const donut = await mountChart(() => (
      <Chart type="donut" data={CHANNELS} color="channel" size="visits" />
    ));
    const pie = await mountChart(() => (
      <Chart type="pie" data={CHANNELS} color="channel" size="visits" />
    ));
    const combo = await mountChart(() => (
      <Chart
        type="combo"
        data={MONTHLY}
        x="month"
        layers={[
          { type: "bar", y: "sales" },
          { type: "line", y: "returns" },
        ]}
      />
    ));

    expect({
      combo: seriesSummary(combo.instance).map((series) => series.type),
      donutHole: innerRadius(donut) !== "0%",
      pieHole: innerRadius(pie) !== "0%",
    }).toStrictEqual({
      combo: ["bar", "line"],
      donutHole: true,
      pieHole: false,
    });
  });

  it("swaps the chart when the type changes", async () => {
    const [type, setType] = createSignal<"bar" | "line">("bar");
    const chart = await mountChart(() => (
      <Chart type={type()} data={MONTHLY} x="month" y="sales" />
    ));

    expect(seriesSummary(chart.instance)[0]?.type).toBe("bar");

    setType("line");
    await vi.waitFor(() => {
      const host = chart.host.parentElement?.querySelector(".rs-echart");

      expect(host).not.toBe(chart.host);
    });
    await vi.waitFor(() => {
      expect(chart.instance.isDisposed()).toBe(true);
    });
  });

  it.each<[string, () => JSX.Element]>([
    [
      "Only one chart axis can contain multiple fields",
      () => (
        <Chart
          type="bar"
          data={MONTHLY}
          x={["month", "sales"]}
          y={["sales", "returns"]}
        />
      ),
    ],
    [
      "The color channel cannot be combined with a multi-field axis",
      () => (
        <Chart
          type="line"
          data={MONTHLY}
          x="month"
          y={["sales", "returns"]}
          color="month"
        />
      ),
    ],
  ])("rejects an encoding it cannot draw: %s", async (message, chart) => {
    render(() => (
      <Errored
        fallback={(error) => (
          <output aria-label="Chart error">{String(error())}</output>
        )}
      >
        {chart()}
      </Errored>
    ));
    const output = await screen.findByLabelText("Chart error");

    expect(output.textContent).toBe(`Error: ${message}`);
  });
});
