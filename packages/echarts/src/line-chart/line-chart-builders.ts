import type {
  EChartsOption,
  LineSeriesOption,
  TooltipComponentOption,
} from "echarts";

import type { EchartTooltipFormatter } from "../core/echart";
import type { EchartTheme } from "../core/theme";

import { buildCategoryAxis, buildValueAxis } from "../helpers/axis-builders";
import {
  buildGridBottom,
  buildGridLeft,
  buildLegendAlign,
  buildValueAxisMin,
  getStepConfig,
  safeToString,
} from "../helpers/chart-builders";
import { DATA_ZERO, GRID_MARGIN, LINE_WIDTH } from "../helpers/constants";
import { resolveTooltipConfig } from "../helpers/tooltip";

interface BuildSeriesParams {
  categories: string[];
  colors: string[];
  connectNulls: boolean;
  data: Record<string, unknown>[];
  smooth: boolean;
  step: false | "start" | "middle" | "end";
}

interface LineChartLocalSubset {
  allowDecimals: boolean;
  autoMinValue: boolean;
  categories: string[];
  colors?: string[];
  connectNulls: boolean;
  curveType: "linear" | "smooth" | "step" | "step-start" | "step-end";
  customTooltip?: unknown;
  data: Record<string, unknown>[];
  index: string;
  legendPosition: "left" | "center" | "right";
  maxValue?: number;
  minValue?: number;
  showGridLines: boolean;
  showLegend: boolean;
  showTooltip: boolean;
  showXAxis: boolean;
  showYAxis: boolean;
  startEndOnly: boolean;
  tickGap: number;
  tooltipFormatter?: EchartTooltipFormatter;
  valueFormatter: (value: number) => string;
  xAxisLabel?: string;
  yAxisLabel?: string;
  yAxisWidth: number;
}

const SYMBOL_SIZE = 8;
const AXIS_MAX_INTERVAL_OFFSET = 2;

function resolveSmooth(curveType: LineChartLocalSubset["curveType"]): boolean {
  return curveType === "smooth";
}

function buildAxisLabelInterval(
  startEndOnly: boolean,
  dataLength: number,
): number | undefined {
  if (startEndOnly) {
    return Math.max(dataLength - AXIS_MAX_INTERVAL_OFFSET, DATA_ZERO);
  }
  return undefined;
}

/** Builds one line series for each category, colored from the palette. */
function buildLineSeries(params: BuildSeriesParams): LineSeriesOption[] {
  return params.categories.map((cat, idx) => {
    const color = params.colors[idx % params.colors.length];
    return {
      connectNulls: params.connectNulls,
      data: params.data.map((row) => {
        const val = row[cat];
        return typeof val === "number" ? val : undefined;
      }),
      emphasis: {
        focus: "series" as const,
      },
      itemStyle: {
        ...(color !== undefined && { color }),
      },
      lineStyle: {
        ...(color !== undefined && { color }),
        width: LINE_WIDTH,
      },
      name: cat,
      showSymbol: false,
      smooth: params.smooth,
      step: params.step,
      symbol: "circle",
      symbolSize: SYMBOL_SIZE,
      type: "line" as const,
    };
  });
}

function buildLineTooltip(local: LineChartLocalSubset): TooltipComponentOption {
  return {
    show: local.showTooltip,
    trigger: "axis" as const,
    ...resolveTooltipConfig({
      defaultValueFormatter: String,
      hasCustomTooltip: local.customTooltip !== undefined,
      tooltipFormatter: local.tooltipFormatter,
      valueFormatter: local.valueFormatter,
    }),
  };
}

/** Builds the complete ECharts option for a line chart from its props and the theme. */
function buildLineOption(
  local: LineChartLocalSubset,
  theme: EchartTheme,
): EChartsOption {
  const xData = local.data.map((row) => safeToString(row[local.index]));
  const colors = local.colors ?? [...theme.palette];
  const series = buildLineSeries({
    categories: local.categories,
    colors,
    connectNulls: local.connectNulls,
    data: local.data,
    smooth: resolveSmooth(local.curveType),
    step: getStepConfig(local.curveType),
  });
  const labelInterval = buildAxisLabelInterval(
    local.startEndOnly,
    xData.length,
  );
  const xAxis = buildCategoryAxis({
    axisLineColor: theme.axisLineColor,
    boundaryGap: false,
    categoryData: xData,
    ...(labelInterval !== undefined && { labelInterval }),
    show: local.showXAxis,
    xAxisLabel: local.xAxisLabel,
  });
  const yAxis = buildValueAxis({
    allowDecimals: local.allowDecimals,
    maxValue: local.maxValue,
    minValue: buildValueAxisMin(local.minValue, local.autoMinValue),
    showGridLines: local.showGridLines,
    showYAxis: local.showYAxis,
    splitLineColor: theme.splitLineColor,
    valueFormatter: local.valueFormatter,
    yAxisLabel: local.yAxisLabel,
    yAxisWidth: local.yAxisWidth,
  });
  return {
    color: colors,
    grid: {
      bottom: buildGridBottom(local.showLegend),
      left: buildGridLeft(local.showYAxis, local.yAxisWidth),
      right: GRID_MARGIN,
      top: GRID_MARGIN,
    },
    legend: {
      bottom: DATA_ZERO,
      data: local.categories,
      show: local.showLegend,
      ...buildLegendAlign(local.legendPosition),
    },
    series,
    tooltip: buildLineTooltip(local),
    xAxis,
    yAxis,
  };
}

export { buildLineOption, buildLineSeries };
