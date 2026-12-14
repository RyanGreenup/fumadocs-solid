import type { EChartsOption, LineSeriesOption } from "echarts";

import type {
  EchartAxisPointerEvent,
  EchartSeriesClickEvent,
  EchartTooltipFormatter,
} from "../core/echart-types";
import type { EchartTheme } from "../core/theme";
import type {
  CategoryAxisOption,
  ValueAxisOption,
} from "../helpers/axis-builders";
import type { AreaChartEventProps, TooltipCallbackProps } from "./types";

import { buildCategoryAxis, buildValueAxis } from "../helpers/axis-builders";
import {
  buildAreaStyle,
  buildGridBottom,
  buildGridLeft,
  buildLegendAlign,
  buildValueAxisMin,
  getStepConfig,
  safeToString,
} from "../helpers/chart-builders";
import { DATA_ZERO, GRID_MARGIN, LINE_WIDTH } from "../helpers/constants";
import { resolveTooltipConfig } from "../helpers/tooltip";

interface SeriesItemConfig {
  cat: string;
  colorStr: string;
  fill: "gradient" | "solid" | "none";
  data: Record<string, unknown>[];
  connectNulls: boolean;
  smooth: boolean;
  stacked: boolean;
  step: false | "start" | "middle" | "end";
}

interface AreaChartLocalSubset {
  allowDecimals: boolean;
  autoMinValue: boolean;
  categories: string[];
  colors?: string[];
  connectNulls: boolean;
  curveType: "linear" | "smooth" | "step" | "step-start" | "step-end";
  customTooltip?: unknown;
  data: Record<string, unknown>[];
  fill: "gradient" | "solid" | "none";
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
  tooltipCallback?: unknown;
  tooltipFormatter?: EchartTooltipFormatter;
  type?: "default" | "stacked" | "percent";
  valueFormatter: (value: number) => string;
  xAxisLabel?: string;
  yAxisLabel?: string;
  yAxisWidth: number;
}

const SYMBOL_SIZE = 8;
const GRADIENT_ALPHA = 0.25;
const AXIS_MAX_INTERVAL_OFFSET = 2;

function resolveLabelInterval(
  startEndOnly: boolean,
  dataLength: number,
): number | undefined {
  if (startEndOnly) {
    return Math.max(dataLength - AXIS_MAX_INTERVAL_OFFSET, DATA_ZERO);
  }
  return undefined;
}

function buildAreaAxes(
  local: AreaChartLocalSubset,
  xData: string[],
  theme: EchartTheme,
): { xAxis: CategoryAxisOption; yAxis: ValueAxisOption } {
  const yMin = buildValueAxisMin(local.minValue, local.autoMinValue);
  const labelInterval = resolveLabelInterval(local.startEndOnly, xData.length);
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
    minValue: yMin,
    showGridLines: local.showGridLines,
    showYAxis: local.showYAxis,
    splitLineColor: theme.splitLineColor,
    valueFormatter: local.valueFormatter,
    yAxisLabel: local.yAxisLabel,
    yAxisWidth: local.yAxisWidth,
  });
  return { xAxis, yAxis };
}

function buildStackId(stacked: boolean): string | undefined {
  if (stacked) {
    return "total";
  }
  return undefined;
}

/** Builds one line series of the area chart from a category column of the data. */
function buildSeriesItem(cfg: SeriesItemConfig): LineSeriesOption {
  const stackId = buildStackId(cfg.stacked);
  const areaStyle = buildAreaStyle(cfg.fill, cfg.colorStr, GRADIENT_ALPHA);
  return {
    ...(areaStyle !== undefined && { areaStyle }),
    connectNulls: cfg.connectNulls,
    data: cfg.data.map((datum): number | undefined => {
      const raw: unknown = datum[cfg.cat];
      if (raw === undefined || raw === null) {
        return undefined;
      }
      return Number(raw);
    }),
    emphasis: {
      focus: "series" as const,
    },
    itemStyle: {
      color: cfg.colorStr,
    },
    lineStyle: {
      color: cfg.colorStr,
      width: LINE_WIDTH,
    },
    name: cfg.cat,
    showSymbol: false,
    smooth: cfg.smooth,
    ...(stackId !== undefined && { stack: stackId }),
    step: cfg.step,
    symbol: "circle",
    symbolSize: SYMBOL_SIZE,
    type: "line" as const,
  };
}

/** Builds the full ECharts option for an area chart from its resolved props and the theme. */
function buildAreaChartOption(
  local: AreaChartLocalSubset,
  theme: EchartTheme,
): EChartsOption {
  const stacked = local.type === "stacked" || local.type === "percent";
  const xData = local.data.map((datum) => safeToString(datum[local.index]));
  const smooth = local.curveType === "smooth";
  const step = getStepConfig(local.curveType);
  const colors = local.colors ?? [...theme.palette];
  const series = local.categories.map((cat, idx) => {
    const colorStr = colors[idx % colors.length] ?? "";
    return buildSeriesItem({
      cat,
      colorStr,
      connectNulls: local.connectNulls,
      data: local.data,
      fill: local.fill,
      smooth,
      stacked,
      step,
    });
  });
  const { xAxis, yAxis } = buildAreaAxes(local, xData, theme);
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
    tooltip: {
      show: local.showTooltip,
      trigger: "axis",
      ...resolveTooltipConfig({
        defaultValueFormatter: String,
        hasCustomTooltip: local.customTooltip !== undefined,
        tooltipFormatter: local.tooltipFormatter,
        valueFormatter: local.valueFormatter,
      }),
    },
    xAxis,
    yAxis,
  };
}

/** Accessors the area chart event handlers read their inputs through. */
interface AreaChartHandlerDeps {
  onValueChange: () => ((value: AreaChartEventProps) => void) | undefined;
  tooltipCallback: () => ((props: TooltipCallbackProps) => void) | undefined;
  getData: () => Record<string, unknown>[];
  getCategories: () => string[];
  getColors: () => string[];
  getIndex: () => string;
}

/** Creates the handler that reports a clicked data point through `onValueChange`. */
function areaHandleSeriesClick(
  deps: AreaChartHandlerDeps,
): (event: EchartSeriesClickEvent) => void {
  return (event): void => {
    const dataPoint = deps.getData()[event.dataIndex];
    deps.onValueChange()?.({
      categoryClicked: event.seriesName,
      eventType: "dot",
      ...dataPoint,
    });
  };
}

/** Creates the handler that reports the hovered data point through `tooltipCallback`. */
function areaHandleAxisPointer(
  deps: AreaChartHandlerDeps,
): (event: EchartAxisPointerEvent) => void {
  return (event): void => {
    const idx = event.dataIndex;
    const data = deps.getData();
    if (idx < DATA_ZERO || idx >= data.length) {
      return;
    }
    const dataPoint = data[idx];
    if (dataPoint === undefined) {
      return;
    }
    const categories = deps.getCategories();
    const colors = deps.getColors();
    deps.tooltipCallback()?.({
      active: true,
      label: safeToString(dataPoint[deps.getIndex()]),
      payload: categories.map((cat, colorIdx) => ({
        category: cat,
        color: colors[colorIdx % colors.length] ?? "",
        value: Number(dataPoint[cat] ?? DATA_ZERO),
      })),
    });
  };
}

/** Creates the handler that clears the tooltip state when the pointer leaves the chart. */
function areaHandleGlobalOut(deps: AreaChartHandlerDeps): () => void {
  return (): void => {
    deps.tooltipCallback()?.({ active: false, label: "", payload: [] });
  };
}

export {
  areaHandleAxisPointer,
  areaHandleGlobalOut,
  areaHandleSeriesClick,
  buildAreaChartOption,
  buildSeriesItem,
};
export type { AreaChartHandlerDeps };
