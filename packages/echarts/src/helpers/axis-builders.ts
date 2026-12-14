import { buildMinInterval } from "./chart-builders";
import {
  AXIS_NAME_GAP,
  AXIS_NAME_GAP_OFFSET,
  Y_AXIS_DEFAULT_WIDTH,
} from "./constants";

function resolveAxisName(
  show: boolean,
  label: string | undefined,
): string | undefined {
  if (show) {
    return label;
  }
  return undefined;
}

/** Settings for the y (value) axis; the optional fields default as `buildValueAxis` documents. */
interface ValueAxisConfig {
  allowDecimals: boolean;
  maxValue: number | undefined;
  minValue: number | "dataMin" | undefined;
  showGridLines: boolean;
  showYAxis: boolean | undefined;
  /** Concrete color for grid split lines (from the chart theme). */
  splitLineColor: string;
  valueFormatter: ((value: number) => string) | undefined;
  yAxisLabel: string | undefined;
  yAxisWidth: number | undefined;
}

/** The value axis option that `buildValueAxis` returns. */
interface ValueAxisOption {
  axisLabel: { formatter: (value: number) => string; show: boolean };
  axisLine: { show: boolean };
  axisTick: { show: boolean };
  max?: number;
  min?: number | "dataMin";
  minInterval?: number;
  name?: string;
  nameGap: number;
  nameLocation: "middle";
  splitLine: { lineStyle: { color: string }; show: boolean };
  type: "value";
}

/** The category axis option that `buildCategoryAxis` returns. */
interface CategoryAxisOption {
  axisLabel: Record<string, unknown> & { show: boolean };
  axisLine: { lineStyle: { color: string } };
  axisTick: { show: boolean };
  boundaryGap?: boolean;
  data: string[];
  name?: string;
  nameGap: number;
  nameLocation: "middle";
  show: boolean;
  type: "category";
}

/** Builds the y (value) axis option: hidden axis line and ticks, themed split lines and an optional rotated name. */
function buildValueAxis(cfg: ValueAxisConfig): ValueAxisOption {
  const show = cfg.showYAxis ?? true;
  const name = resolveAxisName(show, cfg.yAxisLabel);
  const minInterval = buildMinInterval(cfg.allowDecimals);
  return {
    axisLabel: {
      formatter: cfg.valueFormatter ?? String,
      show,
    },
    axisLine: { show: false },
    axisTick: { show: false },
    ...(cfg.maxValue !== undefined && { max: cfg.maxValue }),
    ...(cfg.minValue !== undefined && { min: cfg.minValue }),
    ...(minInterval !== undefined && { minInterval }),
    ...(name !== undefined && { name }),
    nameGap: (cfg.yAxisWidth ?? Y_AXIS_DEFAULT_WIDTH) - AXIS_NAME_GAP_OFFSET,
    nameLocation: "middle" as const,
    splitLine: {
      lineStyle: { color: cfg.splitLineColor },
      show: cfg.showGridLines,
    },
    type: "value" as const,
  };
}

/** Settings for the x (category) axis. */
interface CategoryAxisConfig {
  /** Concrete color for the axis line (from the chart theme). */
  axisLineColor: string;
  boundaryGap?: boolean;
  categoryData: string[];
  labelFormatter?: (value: string, index: number) => string;
  labelInterval?: number;
  show: boolean | undefined;
  tickGap?: number;
  wrapLabels?: number;
  xAxisLabel: string | undefined;
}

function resolveAxisLabelOverlapOptions(
  wrapLabels: number | undefined,
): Record<string, unknown> {
  if (wrapLabels !== undefined) {
    return {
      hideOverlap: false,
      interval: 0,
      overflow: "break",
      width: wrapLabels,
    };
  }
  return { hideOverlap: true };
}

/** Builds the x (category) axis option, with optional label wrapping, interval, formatter and name. */
function buildCategoryAxis(cfg: CategoryAxisConfig): CategoryAxisOption {
  const show = cfg.show ?? true;
  const name = resolveAxisName(show, cfg.xAxisLabel);
  return {
    axisLabel: {
      ...(cfg.labelFormatter !== undefined && {
        formatter: cfg.labelFormatter,
      }),
      ...resolveAxisLabelOverlapOptions(cfg.wrapLabels),
      ...(cfg.labelInterval !== undefined && { interval: cfg.labelInterval }),
      ...(cfg.tickGap !== undefined && { margin: cfg.tickGap }),
      show: true,
    },
    axisLine: { lineStyle: { color: cfg.axisLineColor } },
    axisTick: { show: false },
    ...(cfg.boundaryGap !== undefined && { boundaryGap: cfg.boundaryGap }),
    data: cfg.categoryData,
    ...(name !== undefined && { name }),
    nameGap: AXIS_NAME_GAP,
    nameLocation: "middle" as const,
    show,
    type: "category" as const,
  };
}

export { buildCategoryAxis, buildValueAxis };
export type {
  CategoryAxisConfig,
  CategoryAxisOption,
  ValueAxisConfig,
  ValueAxisOption,
};
