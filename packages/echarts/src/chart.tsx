import type { JSX } from "@solidjs/web";
import type { EChartsType } from "echarts/core";
import type { Component } from "solid-js";

import { Match, Switch } from "solid-js";

import type { ChartProps, ChartRow, SparkChartProps } from "./chart-types";
import type { EchartCustomTooltipProps } from "./core/echart";

import { AreaChart, BarChart, LineChart } from "./chart-cartesian";
import { ComboChart } from "./chart-combo";
import { DonutChart } from "./chart-donut";
import { SparkAreaChart, SparkBarChart, SparkLineChart } from "./chart-spark";

/** Props of a custom tooltip component, for any chart that takes one. */
type ChartCustomTooltipProps = EchartCustomTooltipProps;
/** A component that renders any chart from `ChartProps`. */
type ChartComponent = Component<ChartProps>;
/** The ECharts instance behind a chart. */
type ChartInstance = EChartsType;

// Narrows the props to the member of the union that `type` names
const propsOfType = <
  TRow extends ChartRow,
  Type extends ChartProps<TRow>["type"],
>(
  props: Readonly<ChartProps<TRow>>,
  ...types: Type[]
): Extract<ChartProps<TRow>, { type: Type }> | undefined => {
  const matches = (
    candidate: Readonly<ChartProps<TRow>>,
  ): candidate is Extract<ChartProps<TRow>, { type: Type }> =>
    types.some((type) => type === candidate.type);
  return matches(props) ? props : undefined;
};

// The three spark types share one member of the props union
const sparkProps = <TRow extends ChartRow>(
  props: Readonly<ChartProps<TRow>>,
  type: "spark-area" | "spark-bar" | "spark-line",
): SparkChartProps<TRow> | undefined =>
  props.type === type ? props : undefined;

/**
 * Draws the chart its `type` names from the same props that chart takes.
 * Changing `type` replaces the chart.
 */
function Chart<TRow extends ChartRow>(
  props: Readonly<ChartProps<TRow>>,
): JSX.Element {
  return (
    <Switch>
      <Match when={propsOfType(props, "area")}>
        {(area) => <AreaChart {...area()} />}
      </Match>
      <Match when={propsOfType(props, "bar")}>
        {(bar) => <BarChart {...bar()} />}
      </Match>
      <Match when={propsOfType(props, "combo")}>
        {(combo) => <ComboChart {...combo()} />}
      </Match>
      <Match when={propsOfType(props, "donut", "pie")}>
        {(donut) => (
          <DonutChart
            {...donut()}
            variant={donut().type === "pie" ? "pie" : "donut"}
          />
        )}
      </Match>
      <Match when={propsOfType(props, "line")}>
        {(line) => <LineChart {...line()} />}
      </Match>
      <Match when={sparkProps(props, "spark-area")}>
        {(spark) => <SparkAreaChart {...spark()} />}
      </Match>
      <Match when={sparkProps(props, "spark-bar")}>
        {(spark) => <SparkBarChart {...spark()} />}
      </Match>
      <Match when={sparkProps(props, "spark-line")}>
        {(spark) => <SparkLineChart {...spark()} />}
      </Match>
    </Switch>
  );
}

export { Chart };
export { AreaChart, BarChart, LineChart } from "./chart-cartesian";
export { ComboChart } from "./chart-combo";
export { DonutChart } from "./chart-donut";
export { SparkAreaChart, SparkBarChart, SparkLineChart } from "./chart-spark";
export type { ChartComponent, ChartCustomTooltipProps, ChartInstance };
export type {
  AreaChartProps,
  BarChartProps,
  ChartField,
  ChartFieldDefinition,
  ChartFieldKey,
  ChartFieldType,
  ChartLayer,
  ChartMark,
  ChartProps,
  ChartValueChangeEvent,
  ComboChartProps,
  DonutChartProps,
  LineChartProps,
  SparkChartProps,
} from "./chart-types";
