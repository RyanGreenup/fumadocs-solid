import type { EChartsOption, PieSeriesOption } from "echarts";
import type { ECElementEvent, EChartsType } from "echarts/core";

import type { EchartTooltipParams } from "../core/echart";
import type { EchartTheme } from "../core/theme";

import { isRecord } from "../core/echart-types";
import { safeToString } from "../helpers/chart-builders";
import { DATA_ZERO, DIM_OPACITY, FULL_OPACITY } from "../helpers/constants";
import { resolveColor } from "../helpers/resolve-color";

const SCALE_SIZE = 6;
const INDEX_NOT_FOUND = -1;
const DONUT_INNER_RADIUS = "45%";
const OUTER_RADIUS = "78%";
const PIE_INNER_RADIUS = "0%";
const CHART_CENTER: [string, string] = ["50%", "50%"];
// When a legend is shown along the bottom, shift the pie up so it doesn't overlap.
const CHART_CENTER_WITH_LEGEND: [string, string] = ["50%", "44%"];

type PieSeriesData = NonNullable<PieSeriesOption["data"]>;

interface SeriesItemConfig {
  active: number | undefined;
  category: string;
  colorScale: string[];
  data: Record<string, unknown>[];
  valueKey: string;
}

interface DonutOptionConfig {
  colorScale: string[];
  seriesData: PieSeriesData;
  showLabel: boolean;
  showLegend: boolean;
  valueFormatter: (value: number) => string;
  variant: "donut" | "pie";
}

interface MouseoverExtracted {
  colorStr: string;
  nameStr: string;
  row: Record<string, unknown>;
}

interface LocalDonutProps {
  data: Record<string, unknown>[];
  category: string;
  value: string;
  tooltipCallback?: (props: {
    active: boolean;
    label: string;
    payload: {
      category: string;
      color: string;
      payload: Record<string, unknown>;
      value: number;
    }[];
  }) => void;
}

function resolvePieRadius(variant: "donut" | "pie"): [string, string] {
  if (variant === "pie") {
    return [PIE_INNER_RADIUS, OUTER_RADIUS];
  }
  return [DONUT_INNER_RADIUS, OUTER_RADIUS];
}

function resolvePieCenter(showLegend: boolean): [string, string] {
  if (showLegend) {
    return CHART_CENTER_WITH_LEGEND;
  }
  return CHART_CENTER;
}

interface PieSeriesConfig {
  seriesData: PieSeriesData;
  showLabel: boolean;
  showLegend: boolean;
  variant: "donut" | "pie";
}

/**
 * Builds the single pie series (donut or pie) for the chart.
 * @param cfg - Slice data plus label, legend and variant settings.
 * @returns The series list to place in the ECharts option.
 */
function buildPieSeries(cfg: PieSeriesConfig): PieSeriesOption[] {
  return [
    {
      center: resolvePieCenter(cfg.showLegend),
      data: cfg.seriesData,
      emphasis: {
        scale: true,
        scaleSize: SCALE_SIZE,
      },
      label: {
        color: "#6b7280",
        formatter: "{b}: {d}%",
        show: cfg.showLabel,
      },
      labelLine: {
        show: cfg.showLabel,
      },
      radius: resolvePieRadius(cfg.variant),
      type: "pie",
    },
  ];
}

function getParamProp(params: unknown, key: string): unknown {
  if (isRecord(params) && key in params) {
    return params[key];
  }
  return undefined;
}

function resolveParamString(params: unknown, key: string): string {
  const val = getParamProp(params, key);
  if (typeof val === "string") {
    return val;
  }
  return "";
}

/**
 * Reads the hovered slice index from a mouse event, or -1 when it is
 * missing or outside the data range.
 * @param params - The ECharts mouse event payload.
 * @param dataLen - Number of rows in the chart data.
 * @returns A valid data index, or -1.
 */
function resolveMouseoverIndex(params: unknown, dataLen: number): number {
  const rawIndex = getParamProp(params, "dataIndex");
  const idx = Number(rawIndex ?? INDEX_NOT_FOUND);
  if (idx < DATA_ZERO || idx >= dataLen) {
    return INDEX_NOT_FOUND;
  }
  return idx;
}

/**
 * Collects the name, colour and data row for a hovered slice.
 * @param params - The ECharts mouse event payload.
 * @param localProps - The chart data and column names.
 * @returns The extracted values, or undefined when no slice is hovered.
 */
function extractMouseoverData(
  params: unknown,
  localProps: LocalDonutProps,
): MouseoverExtracted | undefined {
  const idx = resolveMouseoverIndex(params, localProps.data.length);
  const row = localProps.data[idx];
  if (idx === INDEX_NOT_FOUND || row === undefined) {
    return undefined;
  }
  const nameStr =
    resolveParamString(params, "name") ||
    safeToString(row[localProps.category]);
  const colorStr = resolveParamString(params, "color");
  return { colorStr, nameStr, row };
}

/**
 * Registers hover listeners that forward slice hovers to the tooltip callback.
 * @param instance - The ECharts instance to listen on.
 * @param localProps - The chart data, column names and tooltip callback.
 */
function attachMouseListeners(
  instance: EChartsType,
  localProps: LocalDonutProps,
): void {
  instance.on("mouseover", "series", (params: ECElementEvent) => {
    const extracted = extractMouseoverData(params, localProps);
    if (!extracted) {
      return;
    }
    const { colorStr, nameStr, row } = extracted;
    localProps.tooltipCallback?.({
      active: true,
      label: nameStr,
      payload: [
        {
          category: nameStr,
          color: colorStr,
          payload: row,
          value: Number(row[localProps.value] ?? DATA_ZERO),
        },
      ],
    });
  });

  instance.on("mouseout", "series", () => {
    localProps.tooltipCallback?.({
      active: false,
      label: "",
      payload: [],
    });
  });
}

/**
 * Builds one styled series item per data row, dimming all but the active one.
 * @param config - Rows, column names, colours and the active index.
 * @returns The pie series data items.
 */
function buildSeriesData(config: SeriesItemConfig): PieSeriesData {
  return config.data.map((item, dataIndex) => {
    let opacity: number = DIM_OPACITY;
    if (config.active === undefined || config.active === dataIndex) {
      opacity = FULL_OPACITY;
    }
    const color = config.colorScale[dataIndex];
    return {
      itemStyle: {
        ...(color !== undefined && { color }),
        opacity,
      },
      name: safeToString(item[config.category]),
      value: Number(item[config.valueKey] ?? DATA_ZERO),
    };
  });
}

/**
 * Resolves one colour per data row, cycling the given colours or the theme palette.
 * @param data - The chart rows.
 * @param colors - Optional custom colours.
 * @param theme - The active chart theme.
 * @returns A colour string for each row.
 */
function buildColorScale(
  data: Record<string, unknown>[],
  colors: string[] | undefined,
  theme: EchartTheme,
): string[] {
  const cycle = colors ?? [...theme.palette];
  return data.map((_item, index) =>
    resolveColor({
      color: cycle[index % cycle.length],
      colorMap: theme.colorMap,
      idx: index,
      palette: theme.palette,
    }),
  );
}

// ECharts derives `percent` from the same series value as the slice angle, so the
// Percentage and the formatted value always agree with what the slice represents.
/**
 * Creates a tooltip formatter showing the slice name, formatted value and percentage.
 * @param fmt - Formats the slice value.
 * @returns A formatter that returns tooltip markup.
 */
function makeTooltipFormatter(
  fmt: (value: number) => string,
): (params: EchartTooltipParams) => string {
  return (params: EchartTooltipParams): string => {
    const cat = resolveParamString(params, "name");
    const rawValue = getParamProp(params, "value");
    const val = Number(rawValue ?? DATA_ZERO);
    const rawPercent = getParamProp(params, "percent");
    const pct = Number(rawPercent ?? DATA_ZERO);
    return `${cat}<br/>${fmt(val)} - ${pct}%`;
  };
}

/**
 * Builds the full ECharts option for the donut or pie chart.
 * @param cfg - Slice data, colours, label, legend and variant settings.
 * @returns The ECharts option.
 */
function buildDonutOption(cfg: DonutOptionConfig): EChartsOption {
  return {
    color: cfg.colorScale,
    legend: {
      bottom: DATA_ZERO,
      icon: "circle",
      left: "center",
      show: cfg.showLegend,
      type: "scroll",
    },
    series: buildPieSeries({
      seriesData: cfg.seriesData,
      showLabel: cfg.showLabel,
      showLegend: cfg.showLegend,
      variant: cfg.variant,
    }),
    tooltip: {
      formatter: makeTooltipFormatter(cfg.valueFormatter),
      trigger: "item",
    },
  };
}

export {
  attachMouseListeners,
  buildColorScale,
  buildDonutOption,
  buildPieSeries,
  buildSeriesData,
  extractMouseoverData,
  makeTooltipFormatter,
  resolveMouseoverIndex,
};
export type { DonutOptionConfig, PieSeriesConfig, SeriesItemConfig };
