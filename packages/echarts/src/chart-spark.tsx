import type { JSX } from "@solidjs/web";

import { dynamicComponent, omit } from "solid-js";

import type { ChartRow, SparkChartProps } from "./chart-types";

import { createCartesian, selectionHandler } from "./chart-cartesian";
import { definedProps } from "./helpers/defined-props";
import {
  SparkAreaChart as InnerSparkAreaChart,
  SparkBarChart as InnerSparkBarChart,
  SparkLineChart as InnerSparkLineChart,
} from "./spark-chart/spark-chart";

type SparkMark = "area" | "bar" | "line";

const INNER_SPARKS = {
  area: InnerSparkAreaChart,
  bar: InnerSparkBarChart,
  line: InnerSparkLineChart,
};

/**
 * Resolves the encoding of a spark chart and draws it with the inner chart
 * for its mark.
 */
function SparkChart<TRow extends ChartRow>(
  props: Readonly<SparkChartProps<TRow> & { mark: SparkMark }>,
): JSX.Element {
  const normalized = createCartesian(props);
  const rest = omit(props, "color", "data", "mark", "onValueChange", "x", "y");
  // Follows `mark`, so the chart is swapped if it ever changes
  // oxlint-disable-next-line solid/reactivity -- dynamicComponent tracks the accessor
  const Inner = dynamicComponent(() => INNER_SPARKS[props.mark]);
  return (
    <Inner
      {...rest}
      data={normalized().data}
      index={normalized().index}
      categories={normalized().categories}
      {...definedProps({
        onValueChange: selectionHandler(props, normalized, props.mark),
        valueFormatter: props.valueFormatter ?? normalized().valueFormatter,
      })}
    />
  );
}

/** A small filled line with no axes, for use inline or in a table cell. */
function SparkAreaChart<TRow extends ChartRow>(
  props: Readonly<SparkChartProps<TRow>>,
): JSX.Element {
  return <SparkChart {...props} mark="area" />;
}

/** Small bars with no axes, for use inline or in a table cell. */
function SparkBarChart<TRow extends ChartRow>(
  props: Readonly<SparkChartProps<TRow>>,
): JSX.Element {
  return <SparkChart {...props} mark="bar" />;
}

/** A small line with no axes, for use inline or in a table cell. */
function SparkLineChart<TRow extends ChartRow>(
  props: Readonly<SparkChartProps<TRow>>,
): JSX.Element {
  return <SparkChart {...props} mark="line" />;
}

export { SparkAreaChart, SparkBarChart, SparkLineChart };
