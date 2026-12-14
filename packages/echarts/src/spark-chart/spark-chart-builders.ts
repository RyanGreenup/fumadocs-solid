import type { EChartsOption } from "echarts";

import type { EchartTooltipFormatter } from "../core/echart";

import {
  buildAreaStyle,
  buildValueAxisMin,
  getStepConfig,
  safeToString,
} from "../helpers/chart-builders";
import { DATA_ZERO, FALLBACK_COLOR, LINE_WIDTH } from "../helpers/constants";
import { resolveTooltipConfig } from "../helpers/tooltip";

type SparkChartType = "area" | "line" | "bar";

interface BarSeriesItem {
  barMaxWidth: number;
  data: (number | undefined)[];
  itemStyle: {
    color: string;
  };
  name: string;
  type: "bar";
}

interface LineSeriesItem {
  areaStyle?: NonNullable<ReturnType<typeof buildAreaStyle>>;
  connectNulls: boolean;
  data: (number | undefined)[];
  itemStyle: {
    color: string;
  };
  lineStyle: {
    color: string;
    width: number;
  };
  name: string;
  showSymbol: boolean;
  smooth: boolean;
  step: false | "start" | "middle" | "end";
  symbol: string;
  symbolSize: number;
  type: "line";
}

interface LineSeriesConfig {
  areaStyle: ReturnType<typeof buildAreaStyle>;
  category: string;
  color: string;
  connectNulls: boolean;
  points: (number | undefined)[];
  smooth: boolean;
  step: false | "start" | "middle" | "end";
}

/** Everything `buildSparkOption` needs to build the option of a spark chart. */
interface SparkOptionConfig {
  autoMinValue: boolean;
  categories: string[];
  chartType: SparkChartType;
  colors: string[];
  connectNulls: boolean;
  customTooltip: unknown;
  curveType: NonNullable<
    "linear" | "smooth" | "step" | "step-start" | "step-end"
  >;
  data: Record<string, unknown>[];
  /** The value formatter the chart has when the caller sets none. */
  defaultValueFormatter: (value: number) => string;
  fill: NonNullable<"gradient" | "solid" | "none">;
  index: string;
  maxValue: number | undefined;
  minValue: number | undefined;
  showTooltip: boolean;
  tooltipFormatter: EchartTooltipFormatter | undefined;
  valueFormatter: (value: number) => string;
}

const SYMBOL_SIZE = 6;
const BAR_MAX_WIDTH = 9;
const ANIMATION_DURATION = 180;
const GRID_PADDING = 2;

function toNumber(value: unknown): number | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  const next = Number(value);
  if (Number.isFinite(next)) {
    return next;
  }

  return undefined;
}

/** Picks the tooltip axis pointer: a shadow for bars, a line otherwise. */
function resolveAxisPointerType(chartType: SparkChartType): "shadow" | "line" {
  if (chartType === "bar") {
    return "shadow";
  }
  return "line";
}

/** Returns the given categories, or the numeric keys (other than the index) of the first row when none are given. */
function resolveCategories(
  data: Record<string, unknown>[],
  index: string,
  categories: string[],
): string[] {
  if (categories.length > DATA_ZERO) {
    return categories;
  }
  if (data.length === DATA_ZERO) {
    return [];
  }
  const [first] = data;
  if (first === undefined) {
    return [];
  }
  return Object.keys(first).filter(
    (key) => key !== index && typeof first[key] === "number",
  );
}

function buildBarSeries(
  category: string,
  points: (number | undefined)[],
  color: string,
): BarSeriesItem {
  return {
    barMaxWidth: BAR_MAX_WIDTH,
    data: points,
    itemStyle: {
      color,
    },
    name: category,
    type: "bar",
  };
}

function buildLineSeries(config: LineSeriesConfig): LineSeriesItem {
  return {
    ...(config.areaStyle !== undefined && { areaStyle: config.areaStyle }),
    connectNulls: config.connectNulls,
    data: config.points,
    itemStyle: {
      color: config.color,
    },
    lineStyle: {
      color: config.color,
      width: LINE_WIDTH,
    },
    name: config.category,
    showSymbol: false,
    smooth: config.smooth,
    step: config.step,
    symbol: "circle",
    symbolSize: SYMBOL_SIZE,
    type: "line",
  };
}

/** Builds one bar or line series for each category. */
function buildSparkSeries(
  cfg: SparkOptionConfig,
): (BarSeriesItem | LineSeriesItem)[] {
  const smooth = cfg.curveType === "smooth";
  const step = getStepConfig(cfg.curveType);
  return cfg.categories.map((category, categoryIndex) => {
    const color =
      cfg.colors[categoryIndex % cfg.colors.length] ?? FALLBACK_COLOR;
    const points = cfg.data.map((row) => toNumber(row[category]));
    if (cfg.chartType === "bar") {
      return buildBarSeries(category, points, color);
    }
    let fill: NonNullable<"gradient" | "solid" | "none"> = "none";
    if (cfg.chartType === "area") {
      ({ fill } = cfg);
    }
    const areaStyle = buildAreaStyle(fill, color);
    return buildLineSeries({
      areaStyle,
      category,
      color,
      connectNulls: cfg.connectNulls,
      points,
      smooth,
      step,
    });
  });
}

/** Builds the ECharts option of a spark chart: no axes, tight grid, one series per category. */
function buildSparkOption(
  cfg: SparkOptionConfig,
  xData: string[],
): EChartsOption {
  const axisMin = buildValueAxisMin(cfg.minValue, cfg.autoMinValue);
  return {
    animationDuration: ANIMATION_DURATION,
    color: cfg.colors,
    grid: {
      bottom: GRID_PADDING,
      containLabel: false,
      left: GRID_PADDING,
      right: GRID_PADDING,
      top: GRID_PADDING,
    },
    series: buildSparkSeries(cfg),
    tooltip: {
      axisPointer: {
        type: resolveAxisPointerType(cfg.chartType),
      },
      ...resolveTooltipConfig({
        defaultValueFormatter: cfg.defaultValueFormatter,
        hasCustomTooltip: cfg.customTooltip !== undefined,
        tooltipFormatter: cfg.tooltipFormatter,
        valueFormatter: cfg.valueFormatter,
      }),
      show: cfg.showTooltip,
      trigger: "axis",
    },
    xAxis: {
      boundaryGap: cfg.chartType === "bar",
      data: xData,
      show: false,
      type: "category",
    },
    yAxis: {
      ...(cfg.maxValue !== undefined && { max: cfg.maxValue }),
      ...(axisMin !== undefined && { min: axisMin }),
      scale: true,
      show: false,
      splitLine: {
        show: false,
      },
      type: "value",
    },
  };
}

/** Reads the x axis labels (the index column as strings) from the rows. */
function toXData(cfg: SparkOptionConfig): string[] {
  return cfg.data.map((row) => safeToString(row[cfg.index]));
}

export {
  buildSparkOption,
  buildSparkSeries,
  resolveAxisPointerType,
  resolveCategories,
  toXData,
};
export type { SparkOptionConfig };
