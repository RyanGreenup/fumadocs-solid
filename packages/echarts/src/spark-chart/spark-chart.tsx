import type { JSX } from "@solidjs/web";
import type { EChartsOption } from "echarts";
import type { Accessor, Component } from "solid-js";

import { createMemo, omit } from "solid-js";

import type {
  EchartCustomTooltipProps,
  EchartSeriesClickEvent,
  EchartTooltipFormatter,
} from "../core/echart";
import type { EchartTooltipRenderer } from "../core/echart-tooltip";
import type { EchartTheme } from "../core/theme";
import type { PickedWithDefaults } from "../helpers/pick-defaults";
import type { SparkOptionConfig } from "./spark-chart-builders";

import { Echart } from "../core/echart";
import { useEchartTheme } from "../core/theme";
import { pickWithDefaults } from "../helpers/pick-defaults";
import { createTooltipRenderer } from "../helpers/tooltip";
import {
  buildSparkOption,
  resolveCategories,
  toXData,
} from "./spark-chart-builders";

type SparkChartType = "area" | "line" | "bar";

/** Payload of `onValueChange`: the clicked row plus which category and kind of mark was clicked. */
type SparkChartEventProps =
  | {
      eventType: "dot" | "bar";
      categoryClicked: string;
      [key: string]: unknown;
    }
  | undefined;

/** Props a custom tooltip component receives. */
type SparkChartCustomTooltipProps = EchartCustomTooltipProps;

/** Props shared by the spark area, line and bar charts. */
interface SparkChartProps<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  data: T[];
  optionTransform?: (option: EChartsOption) => EChartsOption;
  index: string;
  categories?: string[];
  colors?: string[];
  valueFormatter?: (value: number) => string;
  class?: string;
  style?: JSX.CSSProperties;
  showTooltip?: boolean;
  connectNulls?: boolean;
  curveType?: "linear" | "smooth" | "step" | "step-start" | "step-end";
  fill?: "gradient" | "solid" | "none";
  autoMinValue?: boolean;
  minValue?: number;
  maxValue?: number;

  tooltipFormatter?: EchartTooltipFormatter;
  customTooltip?: Component<SparkChartCustomTooltipProps>;
  onValueChange?: (value: SparkChartEventProps) => void;
}

interface SparkChartBaseProps extends SparkChartProps {
  chartType: SparkChartType;
}

type SparkLocalKey = (typeof SPARK_LOCAL_KEYS)[number];

/** The picked props: those with a default are always present. */
type SparkLocal = PickedWithDefaults<
  SparkChartBaseProps,
  SparkLocalKey,
  typeof SPARK_DEFAULTS
>;

/** Props for `Echart` that are only passed when they have a value. */
interface SparkHostProps {
  class?: string;
  optionTransform?: (option: EChartsOption) => EChartsOption;
  style?: JSX.CSSProperties;
  tooltipRenderer?: EchartTooltipRenderer;
}

interface SparkChartBaseState {
  hostProps: () => SparkHostProps;
  resolvedCategories: () => string[];
  option: () => EChartsOption;
  handleSeriesClick: (event: EchartSeriesClickEvent) => void;
}

const SPARK_DEFAULTS = {
  autoMinValue: true,
  categories: [] as string[],
  connectNulls: true,
  curveType: "smooth" as const,
  fill: "gradient" as const,
  showTooltip: true,
  valueFormatter: (value: number) => value.toString(),
};

const SPARK_LOCAL_KEYS = [
  "autoMinValue",
  "categories",
  "chartType",
  "colors",
  "connectNulls",
  "curveType",
  "customTooltip",
  "data",
  "fill",
  "index",
  "maxValue",
  "minValue",
  "onValueChange",
  "showTooltip",
  "tooltipFormatter",
  "valueFormatter",
] as const;

interface SparkClickLocal {
  onValueChange?: NonNullable<SparkChartBaseProps["onValueChange"]>;
  data: SparkChartBaseProps["data"];
  chartType: SparkChartType;
}

function resolveSparkEventType(chartType: SparkChartType): "bar" | "dot" {
  if (chartType === "bar") {
    return "bar";
  }
  return "dot";
}

function makeSeriesClickHandler(
  local: SparkClickLocal,
): (event: EchartSeriesClickEvent) => void {
  return (event) => {
    if (!local.onValueChange) {
      return;
    }
    const dataPoint = local.data[event.dataIndex];
    const eventType = resolveSparkEventType(local.chartType);
    local.onValueChange({
      categoryClicked: event.seriesName,
      eventType,
      ...dataPoint,
    });
  };
}

function createSparkChartBaseState(
  sparkProps: SparkChartBaseProps,
  theme: Accessor<EchartTheme>,
): SparkChartBaseState {
  const local = pickWithDefaults(sparkProps, SPARK_LOCAL_KEYS, SPARK_DEFAULTS);
  const rest = omit(sparkProps, ...SPARK_LOCAL_KEYS);

  const resolvedCategories = createMemo(() =>
    resolveCategories(local.data, local.index, local.categories),
  );

  const tooltipRenderer = createTooltipRenderer(() => ({
    customTooltip: local.customTooltip,
    data: local.data,
  }));

  const option = createMemo((): EChartsOption => {
    const colors = local.colors ?? [...theme().palette];
    const cfg = buildSparkConfigFromLocal(local, resolvedCategories(), colors);
    return buildSparkOption(cfg, toXData(cfg));
  });

  const hostProps = createMemo((): SparkHostProps => {
    const renderer = tooltipRenderer();
    return {
      ...(rest.class !== undefined && { class: rest.class }),
      ...(rest.optionTransform !== undefined && {
        optionTransform: rest.optionTransform,
      }),
      ...(rest.style !== undefined && { style: rest.style }),
      ...(renderer !== undefined && { tooltipRenderer: renderer }),
    };
  });

  return {
    handleSeriesClick: makeSeriesClickHandler(local),
    hostProps,
    option,
    resolvedCategories,
  };
}

// Helper to merge local props for buildSparkOption
function buildSparkConfigFromLocal(
  local: SparkLocal,
  categories: string[],
  colors: string[],
): SparkOptionConfig {
  return {
    autoMinValue: local.autoMinValue,
    categories,
    chartType: local.chartType,
    colors,
    connectNulls: local.connectNulls,
    curveType: local.curveType,
    customTooltip: local.customTooltip,
    data: local.data,
    defaultValueFormatter: SPARK_DEFAULTS.valueFormatter,
    fill: local.fill,
    index: local.index,
    maxValue: local.maxValue,
    minValue: local.minValue,
    showTooltip: local.showTooltip,
    tooltipFormatter: local.tooltipFormatter,
    valueFormatter: local.valueFormatter,
  };
}

function SparkChartBase(
  sparkProps: Readonly<SparkChartBaseProps>,
): JSX.Element {
  const theme = useEchartTheme();
  const state = createSparkChartBaseState(sparkProps, theme);

  return (
    <Echart
      option={state.option}
      onSeriesClick={state.handleSeriesClick}
      {...state.hostProps()}
    />
  );
}

/** Spark chart that draws each category as a line with an optional filled area. */
function SparkAreaChart(
  sparkAreaProps: Readonly<SparkChartProps>,
): JSX.Element {
  return <SparkChartBase {...sparkAreaProps} chartType="area" />;
}

/** Spark chart that draws each category as a line. */
function SparkLineChart(
  sparkLineProps: Readonly<SparkChartProps>,
): JSX.Element {
  return <SparkChartBase {...sparkLineProps} chartType="line" />;
}

/** Spark chart that draws each category as bars. */
function SparkBarChart(sparkBarProps: Readonly<SparkChartProps>): JSX.Element {
  return <SparkChartBase {...sparkBarProps} chartType="bar" />;
}

export { SparkAreaChart, SparkBarChart, SparkLineChart };
export type {
  SparkChartCustomTooltipProps,
  SparkChartEventProps,
  SparkChartProps,
};
