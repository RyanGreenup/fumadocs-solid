import type { BarSeriesOption, EChartsOption } from "echarts";

import type { EchartTooltipFormatter } from "../core/echart";
import type { EchartTheme } from "../core/theme";
import type { AxisConfig, BarAxes } from "./bar-chart-axis";

import {
  buildGridBottom,
  buildGridLeft,
  buildLegendAlign,
  buildValueAxisMin,
  resolveItemOpacity,
} from "../helpers/chart-builders";
import { DATA_ZERO, FALLBACK_COLOR, GRID_MARGIN } from "../helpers/constants";
import { resolveTooltipConfig } from "../helpers/tooltip";
import { buildAxes } from "./bar-chart-axis";
import { BAR_CHART_DEFAULTS } from "./constants";

interface BarColorParams {
  categories: string[];
  colors: string[];
  value: number;
  categoryIndex: number;
}

interface BarSeriesParams {
  barCategoryGap: string | number | undefined;
  barSelection:
    | {
        dataIndex: number;
        seriesName: string;
      }
    | undefined;
  categories: string[];
  colors: string[];
  data: Record<string, unknown>[];
  isStacked: boolean;
  legendSelection: string | undefined;
}

const POSITIVE_BAR_COLOR = "#10b981";
const NEGATIVE_BAR_COLOR = "#f43f5e";
const ANIMATION_DURATION = 220;
const SINGLE_CATEGORY = 1;

function resolveBarColor(params: BarColorParams): string {
  const { categories, colors, value, categoryIndex } = params;
  if (categories.length === SINGLE_CATEGORY) {
    if (value >= DATA_ZERO) {
      return POSITIVE_BAR_COLOR;
    }
    return NEGATIVE_BAR_COLOR;
  }
  return colors[categoryIndex % colors.length] ?? FALLBACK_COLOR;
}

/** Builds one bar series per category, coloring and dimming each bar by value and current selection. */
function buildBarSeries(params: BarSeriesParams): BarSeriesOption[] {
  const { barCategoryGap } = params;
  return params.categories.map((category, categoryIndex) => ({
    ...(barCategoryGap !== undefined && { barCategoryGap }),
    data: params.data.map((item, dataIndex) => {
      const value = Number(item[category] ?? DATA_ZERO);
      const opacity = resolveItemOpacity({
        category,
        dataIndex,
        legendSelection: params.legendSelection,
        pointSelection: params.barSelection,
      });
      return {
        itemStyle: {
          color: resolveBarColor({
            categories: params.categories,
            categoryIndex,
            colors: params.colors,
            value,
          }),
          opacity,
        },
        value,
      };
    }),
    emphasis: {
      focus: "series" as const,
    },
    name: category,
    ...(params.isStacked && { stack: "stack" }),
    type: "bar" as const,
  }));
}

function buildLegendType(enableLegendSlider: boolean): "scroll" | "plain" {
  if (enableLegendSlider) {
    return "scroll";
  }
  return "plain";
}

interface BarChartOptionParams {
  activeBar: () => { dataIndex: number; seriesName: string } | undefined;
  activeLegend: () => string | undefined;
  categoryAxisLabelFormatter: (value: string, index: number) => string;
  categoryData: () => string[];
  local: {
    allowDecimals: boolean;
    barCategoryGap?: string | number;
    categories: string[];
    colors?: string[];
    data: Record<string, unknown>[];
    enableLegendSlider: boolean;
    layout: "vertical" | "horizontal";
    maxValue?: number;
    minValue?: number;
    showGridLines: boolean;
    showLegend: boolean;
    showTooltip: boolean;
    showXAxis: boolean;
    showYAxis: boolean;
    tickGap: number;
    type: "default" | "stacked";
    valueFormatter: (value: number) => string;
    yAxisWidth: number;
    xAxisLabel?: string;
    yAxisLabel?: string;
    tooltipFormatter?: EchartTooltipFormatter;
    customTooltip?: unknown;
    autoMinValue: boolean;
    legendPosition: "left" | "center" | "right";
    wrapLabels?: number;
  };
  theme: EchartTheme;
}

function buildBarAxes(params: BarChartOptionParams): BarAxes {
  const { wrapLabels } = params.local;
  const axisConfig: AxisConfig = {
    allowDecimals: params.local.allowDecimals,
    categoryAxisLabelFormatter: params.categoryAxisLabelFormatter,
    categoryData: params.categoryData(),
    maxValue: params.local.maxValue,
    showGridLines: params.local.showGridLines,
    tickGap: params.local.tickGap,
    valueAxisMin: buildValueAxisMin(
      params.local.minValue,
      params.local.autoMinValue,
    ),
    valueFormatter: params.local.valueFormatter,
    ...(wrapLabels !== undefined && { wrapLabels }),
    yAxisWidth: params.local.yAxisWidth,
  };
  return buildAxes({
    axisConfig,
    axisLineColor: params.theme.axisLineColor,
    isHorizontal: params.local.layout !== "vertical",
    showXAxis: params.local.showXAxis,
    showYAxis: params.local.showYAxis,
    splitLineColor: params.theme.splitLineColor,
    xAxisLabel: params.local.xAxisLabel,
    yAxisLabel: params.local.yAxisLabel,
  });
}

/** Builds the complete ECharts option for a bar chart from its settings, selection state and theme. */
function buildBarChartOption(params: BarChartOptionParams): EChartsOption {
  const { xAxis, yAxis } = buildBarAxes(params);
  const colors = params.local.colors ?? [...params.theme.palette];
  const series = buildBarSeries({
    barCategoryGap: params.local.barCategoryGap,
    barSelection: params.activeBar(),
    categories: params.local.categories,
    colors,
    data: params.local.data,
    isStacked: params.local.type === "stacked",
    legendSelection: params.activeLegend(),
  });
  return {
    animationDuration: ANIMATION_DURATION,
    // Top-level palette keeps legend swatches in sync with the per-datum
    // itemStyle colors applied in buildBarSeries.
    color: colors,
    grid: {
      bottom: buildGridBottom(params.local.showLegend, params.local.xAxisLabel),
      left: buildGridLeft(params.local.showYAxis, params.local.yAxisWidth),
      right: GRID_MARGIN,
      top: GRID_MARGIN,
    },
    legend: {
      bottom: DATA_ZERO,
      data: params.local.categories,
      show: params.local.showLegend,
      type: buildLegendType(params.local.enableLegendSlider),
      ...buildLegendAlign(params.local.legendPosition),
    },
    series,
    tooltip: {
      axisPointer: { type: "shadow" },
      show: params.local.showTooltip,
      trigger: "axis",
      ...resolveTooltipConfig({
        defaultValueFormatter: BAR_CHART_DEFAULTS.valueFormatter,
        hasCustomTooltip: params.local.customTooltip !== undefined,
        tooltipFormatter: params.local.tooltipFormatter,
        valueFormatter: params.local.valueFormatter,
      }),
    },
    xAxis,
    yAxis,
  };
}

export { buildBarChartOption, buildBarSeries };
