import type { JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";

import { createMemo, omit } from "solid-js";

import type { NormalizedCartesian } from "./chart-encoding";
import type {
  AreaChartProps,
  BarChartProps,
  CartesianEncodingProps,
  ChartMark,
  ChartRow,
  LineChartProps,
} from "./chart-types";

import { AreaChart as InnerAreaChart } from "./area-chart/area-chart";
import { BarChart as InnerBarChart } from "./bar-chart/bar-chart";
import { normalizeCartesian, toValueChangeHandler } from "./chart-encoding";
import { definedProps } from "./helpers/defined-props";
import { LineChart as InnerLineChart } from "./line-chart/line-chart";

type InnerAreaType = "default" | "percent" | "stacked";

const AREA_TYPES: Record<"normal" | "percent", InnerAreaType> = {
  normal: "stacked",
  percent: "percent",
};

/**
 * The wide shape of a cartesian encoding, kept in step with the props.
 *
 * @param props - The chart props; read inside the memo, so they stay reactive.
 * @returns An accessor for the normalized encoding.
 */
function createCartesian<TRow extends ChartRow>(
  props: Readonly<CartesianEncodingProps<TRow>>,
): Accessor<NormalizedCartesian<TRow>> {
  return createMemo(() =>
    normalizeCartesian({
      color: props.color,
      data: props.data,
      x: props.x,
      y: props.y,
    }),
  );
}

/**
 * Builds the selection handler for a chart whose series all share one mark.
 *
 * @param props - The chart props.
 * @param normalized - The chart's normalized encoding.
 * @param mark - The mark the chart draws with.
 * @returns The handler for the inner chart, or `undefined` without a callback.
 */
function selectionHandler<TRow extends ChartRow>(
  props: Readonly<CartesianEncodingProps<TRow>>,
  normalized: Accessor<NormalizedCartesian<TRow>>,
  mark: ChartMark,
): ReturnType<typeof toValueChangeHandler> {
  return toValueChangeHandler({
    onValueChange: props.onValueChange,
    data: props.data,
    mark: () => mark,
    sourceRow: normalized().sourceRow,
  });
}

/**
 * Bars over a category axis. Give several measure fields on one axis for
 * wide data, or one measure with a `color` field for tidy data; measures on
 * the x axis lay the bars out horizontally.
 */
function BarChart<TRow extends ChartRow>(
  props: Readonly<BarChartProps<TRow>>,
): JSX.Element {
  const normalized = createCartesian(props);
  const rest = omit(props, "color", "data", "onValueChange", "stack", "x", "y");
  return (
    <InnerBarChart
      {...rest}
      data={normalized().data}
      index={normalized().index}
      categories={normalized().categories}
      layout={normalized().layout}
      type={props.stack === true ? "stacked" : "default"}
      {...definedProps({
        onValueChange: selectionHandler(props, normalized, "bar"),
        valueFormatter: props.valueFormatter ?? normalized().valueFormatter,
        xAxisLabel: props.xAxisLabel ?? normalized().xLabel,
        yAxisLabel: props.yAxisLabel ?? normalized().yLabel,
      })}
    />
  );
}

/**
 * Lines over a category axis, one per measure field (wide data) or per
 * value of the `color` field (tidy data).
 */
function LineChart<TRow extends ChartRow>(
  props: Readonly<LineChartProps<TRow>>,
): JSX.Element {
  const normalized = createCartesian(props);
  const rest = omit(props, "color", "data", "onValueChange", "x", "y");
  return (
    <InnerLineChart
      {...rest}
      data={normalized().data}
      index={normalized().index}
      categories={normalized().categories}
      {...definedProps({
        onValueChange: selectionHandler(props, normalized, "line"),
        valueFormatter: props.valueFormatter ?? normalized().valueFormatter,
        xAxisLabel: props.xAxisLabel ?? normalized().xLabel,
        yAxisLabel: props.yAxisLabel ?? normalized().yLabel,
      })}
    />
  );
}

/**
 * Filled lines over a category axis, one per measure field (wide data) or
 * per value of the `color` field (tidy data), optionally stacked.
 */
function AreaChart<TRow extends ChartRow>(
  props: Readonly<AreaChartProps<TRow>>,
): JSX.Element {
  const normalized = createCartesian(props);
  const rest = omit(props, "color", "data", "onValueChange", "stack", "x", "y");
  return (
    <InnerAreaChart
      {...rest}
      data={normalized().data}
      index={normalized().index}
      categories={normalized().categories}
      type={props.stack === undefined ? "default" : AREA_TYPES[props.stack]}
      {...definedProps({
        onValueChange: selectionHandler(props, normalized, "area"),
        valueFormatter: props.valueFormatter ?? normalized().valueFormatter,
        xAxisLabel: props.xAxisLabel ?? normalized().xLabel,
        yAxisLabel: props.yAxisLabel ?? normalized().yLabel,
      })}
    />
  );
}

export { AreaChart, BarChart, createCartesian, LineChart, selectionHandler };
