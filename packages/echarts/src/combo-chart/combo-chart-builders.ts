import type { EChartsOption, GridComponentOption } from "echarts";

import type { EchartTooltipFormatter } from "../core/echart";
import type { EchartTheme } from "../core/theme";
import type { CategoryAxisOption } from "../helpers/axis-builders";
import type { ValueAxisMin } from "../helpers/chart-builders";
import type { TooltipConfig } from "../helpers/tooltip";
import type { ComboSeriesConfig } from "./types";

import { buildCategoryAxis } from "../helpers/axis-builders";
import {
  buildGridLeft,
  buildLegendAlign,
  safeToString,
} from "../helpers/chart-builders";
import {
  DATA_ZERO,
  GRID_MARGIN,
  MIN_INTERVAL_INTEGERS,
  Y_AXIS_DEFAULT_WIDTH,
} from "../helpers/constants";
import { formatTooltipValue } from "../helpers/tooltip";
import {
  buildComboGridBottom,
  buildComboGridRight,
} from "./combo-chart-helpers";
import {
  buildComboBars,
  buildComboLines,
  buildComboYAxis,
} from "./combo-series-builders";

interface ComboOptionParams {
  activeLegend: () => string | undefined;
  activePoint: () => { seriesName: string; dataIndex: number } | undefined;
  allCategories: () => string[];
  barColors: () => string[];
  categoryData: () => string[];
  colorByCategory: () => Map<string, string>;
  lineColors: () => string[];
  local: {
    allowDecimals: boolean;
    barSeries: ComboSeriesConfig;
    data: Record<string, unknown>[];
    enableBiaxial: boolean;
    legendPosition: "left" | "center" | "right";
    lineSeries: ComboSeriesConfig;
    maxValue?: number;
    minValue?: number;
    showGridLines: boolean;
    showLegend: boolean;
    showTooltip: boolean;
    showXAxis: boolean;
    startEndOnly: boolean;
    tickGap: number;
    customTooltip?: unknown;
    tooltipFormatter?: EchartTooltipFormatter;
  };
  theme: EchartTheme;
  valueAxisMin: () => ValueAxisMin;
}

function buildStartEndFormatter(totalLength: number) {
  return (value: string, labelIndex: number): string => {
    if (
      labelIndex === DATA_ZERO ||
      labelIndex === totalLength - MIN_INTERVAL_INTEGERS
    ) {
      return value;
    }
    return "";
  };
}

function resolveComboLabelFormatter(
  startEndOnly: boolean,
  totalLength: number,
): ((value: string, index: number) => string) | undefined {
  if (startEndOnly) {
    return buildStartEndFormatter(totalLength);
  }
  return undefined;
}

function buildComboXAxis(
  params: ComboOptionParams,
  catData: string[],
): CategoryAxisOption {
  const labelFormatter = resolveComboLabelFormatter(
    params.local.startEndOnly,
    catData.length,
  );
  return buildCategoryAxis({
    axisLineColor: params.theme.axisLineColor,
    categoryData: catData,
    ...(labelFormatter !== undefined && { labelFormatter }),
    show: params.local.showXAxis,
    tickGap: params.local.tickGap,
    xAxisLabel: undefined,
  });
}

function buildComboGrid(params: ComboOptionParams): GridComponentOption {
  return {
    bottom: buildComboGridBottom(params.local.showLegend),
    left: buildGridLeft(
      params.local.barSeries.showYAxis ?? true,
      params.local.barSeries.yAxisWidth ?? Y_AXIS_DEFAULT_WIDTH,
    ),
    right: buildComboGridRight(
      params.local.enableBiaxial,
      params.local.lineSeries.showYAxis,
      params.local.lineSeries.yAxisWidth,
    ),
    top: GRID_MARGIN,
  };
}

// Precedence: a custom tooltip component draws the whole body itself, then
// `tooltipFormatter`, then the per-layer and default value formatters
function buildComboTooltipFormat(
  local: ComboOptionParams["local"],
): TooltipConfig {
  if (local.customTooltip !== undefined) {
    return {};
  }
  if (local.tooltipFormatter !== undefined) {
    return { formatter: local.tooltipFormatter };
  }
  return { valueFormatter: formatTooltipValue };
}

/** Builds the full ECharts option for the combo chart from the current selection, theme and rows. */
function buildComboChartOption(params: ComboOptionParams): EChartsOption {
  const pointSelection = params.activePoint();
  const legendSelection = params.activeLegend();
  const colorMap = params.colorByCategory();
  const catData = params.categoryData();
  const { yAxis, lineYAxisIndex } = buildComboYAxis(
    params.local,
    params.valueAxisMin,
    params.theme,
  );
  const bars = buildComboBars({
    barCategories: params.local.barSeries.categories,
    colorMap,
    data: params.local.data,
    legendSelection,
    pointSelection,
    valueFormatter: params.local.barSeries.valueFormatter,
  });
  const lines = buildComboLines({
    areaCategories: params.local.lineSeries.areaCategories ?? [],
    colorMap,
    data: params.local.data,
    legendSelection,
    lineCategories: params.local.lineSeries.categories,
    lineYAxisIndex,
    valueFormatter: params.local.lineSeries.valueFormatter,
  });
  return {
    color: [...params.barColors(), ...params.lineColors()],
    grid: buildComboGrid(params),
    legend: {
      bottom: DATA_ZERO,
      data: params.allCategories(),
      show: params.local.showLegend,
      ...buildLegendAlign(params.local.legendPosition),
    },
    series: [...bars, ...lines],
    tooltip: {
      axisPointer: { type: "shadow" },
      show: params.local.showTooltip,
      trigger: "axis",
      ...buildComboTooltipFormat(params.local),
    },
    xAxis: buildComboXAxis(params, catData),
    yAxis,
  };
}

interface ComboAxisValuesLocal {
  autoMinValue: boolean;
  data: Record<string, unknown>[];
  index: string;
  minValue?: number;
}

function resolveValueAxisMin(local: ComboAxisValuesLocal): ValueAxisMin {
  if (local.minValue !== undefined) {
    return local.minValue;
  }
  if (local.autoMinValue) {
    return "dataMin" as const;
  }
  return undefined;
}

/** The accessors for the category labels and the minimum of the value axis. */
interface ComboAxisValues {
  categoryData: () => string[];
  valueAxisMin: () => number | "dataMin" | undefined;
}

/** Builds accessors for the category labels and the value axis minimum; both read `local` when called. */
function buildComboAxisValues(local: ComboAxisValuesLocal): ComboAxisValues {
  const valueAxisMin = (): number | "dataMin" | undefined =>
    resolveValueAxisMin(local);
  const categoryData = (): string[] =>
    local.data.map((item) => safeToString(item[local.index]));
  return { categoryData, valueAxisMin };
}

export { buildComboAxisValues, buildComboChartOption };
export type { ComboAxisValues };
export { buildComboColorMaps } from "./combo-color-maps";
export {
  buildComboBars,
  buildComboLines,
  buildComboYAxis,
} from "./combo-series-builders";
