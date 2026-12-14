import type { BarSeriesOption, LineSeriesOption } from "echarts";

import type { EchartTheme } from "../core/theme";
import type { AxisValueConfig } from "./combo-chart-helpers";
import type { ComboSeriesConfig } from "./types";

import { buildAreaStyle } from "../helpers/chart-builders";
import { DATA_ZERO, FALLBACK_COLOR, LINE_WIDTH } from "../helpers/constants";
import { toTooltipValueFormatter } from "../helpers/tooltip";
import {
  buildBiaxialYAxes,
  buildSingleYAxis,
  resolveBarOpacity,
  resolveLineOpacity,
  Y_AXIS_INDEX_LEFT,
  Y_AXIS_INDEX_RIGHT,
} from "./combo-chart-helpers";

const LINE_SYMBOL_SIZE = 7;

interface ComboLocal {
  allowDecimals: boolean;
  barSeries: ComboSeriesConfig;
  data: Record<string, unknown>[];
  enableBiaxial: boolean;
  lineSeries: ComboSeriesConfig;
  maxValue?: number;
  minValue?: number;
  showGridLines: boolean;
}

interface ValueAxisMin {
  valueAxisMin: () => number | "dataMin" | undefined;
}

/** The y axis option(s) of the combo chart and the axis index the lines are drawn on. */
interface ComboYAxisResult {
  lineYAxisIndex: number;
  yAxis: Record<string, unknown>[] | Record<string, unknown>;
}

/**
 * Builds the y axes for the bars and lines, one shared axis or two when
 * biaxial, and reports which axis index the lines use.
 */
function buildComboYAxis(
  local: ComboLocal,
  valueAxisMin: ValueAxisMin["valueAxisMin"],
  theme: EchartTheme,
): ComboYAxisResult {
  const axisCfgBase = {
    allowDecimals: local.allowDecimals,
    maxValue: local.maxValue,
    minValue: valueAxisMin(),
    showGridLines: local.showGridLines,
    splitLineColor: theme.splitLineColor,
  };
  const barAxisCfg: AxisValueConfig = {
    ...axisCfgBase,
    showYAxis: local.barSeries.showYAxis,
    valueFormatter: local.barSeries.valueFormatter,
    yAxisLabel: local.barSeries.yAxisLabel,
    yAxisWidth: local.barSeries.yAxisWidth,
  };
  const lineAxisCfg: AxisValueConfig = {
    ...axisCfgBase,
    showYAxis: local.lineSeries.showYAxis,
    valueFormatter: local.lineSeries.valueFormatter,
    yAxisLabel: local.lineSeries.yAxisLabel,
    yAxisWidth: local.lineSeries.yAxisWidth,
  };
  if (local.enableBiaxial) {
    return {
      lineYAxisIndex: Y_AXIS_INDEX_RIGHT,
      yAxis: buildBiaxialYAxes(barAxisCfg, lineAxisCfg),
    };
  }
  return {
    lineYAxisIndex: Y_AXIS_INDEX_LEFT,
    yAxis: buildSingleYAxis(barAxisCfg, lineAxisCfg),
  };
}

interface SeriesTooltip {
  tooltip?: { valueFormatter: (value: unknown) => string };
}

// A layer's own value formatter applies to its series only; the chart's
// tooltip formats the others
function seriesTooltip(
  valueFormatter: ((value: number) => string) | undefined,
): SeriesTooltip {
  if (valueFormatter === undefined) {
    return {};
  }
  return {
    tooltip: { valueFormatter: toTooltipValueFormatter(valueFormatter) },
  };
}

interface ComboBarsConfig {
  /** Formats the values of these series in the tooltip. */
  valueFormatter: ((value: number) => string) | undefined;
  colorMap: Map<string, string>;
  legendSelection: string | undefined;
  data: Record<string, unknown>[];
  barCategories: string[];
  pointSelection: { seriesName: string; dataIndex: number } | undefined;
}

/** Builds one bar series per bar category, dimming bars that are not selected. */
function buildComboBars(cfg: ComboBarsConfig): BarSeriesOption[] {
  return cfg.barCategories.map((category): BarSeriesOption => {
    const color = cfg.colorMap.get(category);
    return {
      data: cfg.data.map((item, dataIndex) => ({
        itemStyle: {
          ...(color !== undefined && { color }),
          opacity: resolveBarOpacity({
            category,
            dataIndex,
            legendSelection: cfg.legendSelection,
            pointSelection: cfg.pointSelection,
          }),
        },
        value: Number(item[category] ?? DATA_ZERO),
      })),
      emphasis: { focus: "series" as const },
      name: category,
      ...seriesTooltip(cfg.valueFormatter),
      type: "bar" as const,
      yAxisIndex: Y_AXIS_INDEX_LEFT,
    };
  });
}

interface ComboLinesConfig {
  /** The line categories that are drawn as filled areas. */
  areaCategories: readonly string[];
  /** Formats the values of these series in the tooltip. */
  valueFormatter: ((value: number) => string) | undefined;
  colorMap: Map<string, string>;
  legendSelection: string | undefined;
  lineYAxisIndex: number;
  data: Record<string, unknown>[];
  lineCategories: string[];
}

/** Builds one line series per line category, dimming lines that are not selected. */
function buildComboLines(cfg: ComboLinesConfig): LineSeriesOption[] {
  return cfg.lineCategories.map((category): LineSeriesOption => {
    const color = cfg.colorMap.get(category);
    const areaStyle = cfg.areaCategories.includes(category)
      ? buildAreaStyle("gradient", color ?? FALLBACK_COLOR)
      : undefined;
    return {
      ...(areaStyle !== undefined && { areaStyle }),
      data: cfg.data.map((item) => Number(item[category] ?? DATA_ZERO)),
      emphasis: { focus: "series" as const },
      itemStyle: {
        ...(color !== undefined && { color }),
        opacity: resolveLineOpacity(cfg.legendSelection, category),
      },
      lineStyle: {
        ...(color !== undefined && { color }),
        width: LINE_WIDTH,
      },
      name: category,
      ...seriesTooltip(cfg.valueFormatter),
      showSymbol: false,
      smooth: true,
      symbol: "circle",
      symbolSize: LINE_SYMBOL_SIZE,
      type: "line" as const,
      yAxisIndex: cfg.lineYAxisIndex,
    };
  });
}

export { buildComboBars, buildComboLines, buildComboYAxis };
export type { ComboYAxisResult };
