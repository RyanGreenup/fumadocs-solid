import { buildValueAxis } from "../helpers/axis-builders";
import { resolveItemOpacity } from "../helpers/chart-builders";
import {
  DATA_ZERO,
  DIM_OPACITY,
  FULL_OPACITY,
  GRID_MARGIN,
  LEGEND_HEIGHT,
  MIN_INTERVAL_INTEGERS,
  Y_AXIS_DEFAULT_WIDTH,
} from "../helpers/constants";

const Y_AXIS_INDEX_LEFT = 0;
const Y_AXIS_INDEX_RIGHT = 1;

/** Value axis settings of one series group, before they are turned into an axis option. */
interface AxisValueConfig {
  allowDecimals: boolean;
  maxValue: number | undefined;
  minValue: number | "dataMin" | undefined;
  showGridLines: boolean;
  showYAxis: boolean | undefined;
  /** Concrete grid split-line color (from the chart theme). */
  splitLineColor: string;
  valueFormatter: ((value: number) => string) | undefined;
  yAxisLabel: string | undefined;
  yAxisWidth: number | undefined;
}

/** Opacity of one bar: dimmed unless it matches the selected legend entry or point. */
function resolveBarOpacity(params: {
  category: string;
  dataIndex: number;
  legendSelection: string | undefined;
  pointSelection:
    | {
        seriesName: string;
        dataIndex: number;
      }
    | undefined;
}): number {
  return resolveItemOpacity({
    category: params.category,
    dataIndex: params.dataIndex,
    legendSelection: params.legendSelection,
    pointSelection: params.pointSelection,
  });
}

/** Opacity of a line series: dimmed when another legend entry is selected. */
function resolveLineOpacity(
  legendSelection: string | undefined,
  category: string,
): number {
  if (legendSelection !== undefined && legendSelection !== category) {
    return DIM_OPACITY;
  }
  return FULL_OPACITY;
}

function buildValueFormatter(
  formatter: ((value: number) => string) | undefined,
): (value: number) => string {
  if (formatter !== undefined) {
    return formatter;
  }
  return String;
}

function buildFallbackFormatter(
  barFormatter: ((value: number) => string) | undefined,
  lineFormatter: ((value: number) => string) | undefined,
): (value: number) => string {
  if (barFormatter !== undefined) {
    return barFormatter;
  }
  if (lineFormatter !== undefined) {
    return lineFormatter;
  }
  return String;
}

/** Builds the left (bars) and right (lines) value axes for a biaxial chart. */
function buildBiaxialYAxes(
  barCfg: AxisValueConfig,
  lineCfg: AxisValueConfig,
): Record<string, unknown>[] {
  return [
    {
      ...buildValueAxis({
        allowDecimals: barCfg.allowDecimals,
        maxValue: barCfg.maxValue,
        minValue: barCfg.minValue,
        showGridLines: barCfg.showGridLines,
        showYAxis: barCfg.showYAxis ?? true,
        splitLineColor: barCfg.splitLineColor,
        valueFormatter: buildValueFormatter(barCfg.valueFormatter),
        yAxisLabel: barCfg.yAxisLabel,
        yAxisWidth: barCfg.yAxisWidth,
      }),
    },
    {
      ...buildValueAxis({
        allowDecimals: lineCfg.allowDecimals,
        maxValue: lineCfg.maxValue,
        minValue: lineCfg.minValue,
        showGridLines: false,
        showYAxis: lineCfg.showYAxis ?? true,
        splitLineColor: lineCfg.splitLineColor,
        valueFormatter: buildValueFormatter(lineCfg.valueFormatter),
        yAxisLabel: lineCfg.yAxisLabel,
        yAxisWidth: lineCfg.yAxisWidth,
      }),
      position: "right" as const,
      splitLine: { show: false },
    },
  ];
}

/** Builds the one shared value axis, taking each setting from the bars first, then the lines. */
function buildSingleYAxis(
  barCfg: AxisValueConfig,
  lineCfg: AxisValueConfig,
): Record<string, unknown> {
  return {
    ...buildValueAxis({
      allowDecimals: barCfg.allowDecimals,
      maxValue: barCfg.maxValue,
      minValue: barCfg.minValue,
      showGridLines: barCfg.showGridLines,
      showYAxis: barCfg.showYAxis ?? true,
      splitLineColor: barCfg.splitLineColor,
      valueFormatter: buildFallbackFormatter(
        barCfg.valueFormatter,
        lineCfg.valueFormatter,
      ),
      yAxisLabel: barCfg.yAxisLabel ?? lineCfg.yAxisLabel,
      yAxisWidth: barCfg.yAxisWidth,
    }),
  };
}

/** Right grid margin: room for the second value axis when it is shown, else the plain margin. */
function buildComboGridRight(
  enableBiaxial: boolean,
  lineShowYAxis: boolean | undefined,
  lineYAxisWidth: number | undefined,
): number {
  if (enableBiaxial && lineShowYAxis !== false) {
    return lineYAxisWidth ?? Y_AXIS_DEFAULT_WIDTH;
  }
  return GRID_MARGIN;
}

/** Bottom grid margin: room for the legend when it is shown, else the plain margin. */
function buildComboGridBottom(showLegend: boolean): number {
  if (showLegend) {
    return LEGEND_HEIGHT;
  }
  return GRID_MARGIN;
}

/** Builds the x axis label option, showing only the first and last label when `startEndOnly`. */
function buildComboXAxisLabel(
  startEndOnly: boolean,
  tickGap: number,
  totalLength: number,
): Record<string, unknown> {
  if (!startEndOnly) {
    return {
      margin: tickGap,
    };
  }
  return {
    formatter: (value: string, labelIndex: number): string => {
      if (
        labelIndex === DATA_ZERO ||
        labelIndex === totalLength - MIN_INTERVAL_INTEGERS
      ) {
        return value;
      }
      return "";
    },
    margin: tickGap,
  };
}

export {
  buildBiaxialYAxes,
  buildComboGridBottom,
  buildComboGridRight,
  buildComboXAxisLabel,
  buildSingleYAxis,
  resolveBarOpacity,
  resolveLineOpacity,
  Y_AXIS_INDEX_LEFT,
  Y_AXIS_INDEX_RIGHT,
};
export type { AxisValueConfig };
export { DATA_ZERO, Y_AXIS_DEFAULT_WIDTH } from "../helpers/constants";
