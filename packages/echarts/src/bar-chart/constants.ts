import { Y_AXIS_DEFAULT_WIDTH } from "../helpers/constants";

/** The values a bar chart uses for props that are not given. */
export interface BarChartDefaults {
  allowDecimals: boolean;
  autoMinValue: boolean;
  categories: string[];
  data: Record<string, unknown>[];
  enableLegendSlider: boolean;
  intervalType: "preserveStartEnd" | "equidistantPreserveStart";
  layout: "vertical" | "horizontal";
  legendPosition: "left" | "center" | "right";
  showGridLines: boolean;
  showLegend: boolean;
  showTooltip: boolean;
  showXAxis: boolean;
  showYAxis: boolean;
  startEndOnly: boolean;
  tickGap: number;
  type: "default" | "stacked";
  valueFormatter: (value: number) => string;
  yAxisWidth: number;
}

export { safeToString } from "../helpers/chart-builders";
export {
  MIN_INTERVAL_INTEGERS as LAST_INDEX_OFFSET,
  DATA_ZERO as ZERO,
} from "../helpers/constants";

export const DEFAULT_TICK_GAP = 5;

export const DEFAULT_Y_AXIS_WIDTH: number = Y_AXIS_DEFAULT_WIDTH;

export const BAR_CHART_DEFAULTS: BarChartDefaults = {
  allowDecimals: true,
  autoMinValue: false,
  categories: [],
  data: [],
  enableLegendSlider: false,
  intervalType: "equidistantPreserveStart",
  layout: "horizontal",
  legendPosition: "right",
  showGridLines: true,
  showLegend: true,
  showTooltip: true,
  showXAxis: true,
  showYAxis: true,
  startEndOnly: false,
  tickGap: DEFAULT_TICK_GAP,
  type: "default",
  valueFormatter: (value: number): string => value.toString(),
  yAxisWidth: DEFAULT_Y_AXIS_WIDTH,
};

export const BAR_SPLIT_KEYS = [
  "data",
  "index",
  "categories",
  "valueFormatter",
  "startEndOnly",
  "showXAxis",
  "showYAxis",
  "showGridLines",
  "yAxisWidth",
  "intervalType",
  "showTooltip",
  "showLegend",
  "autoMinValue",
  "minValue",
  "maxValue",
  "allowDecimals",
  "onValueChange",
  "enableLegendSlider",
  "tickGap",
  "barCategoryGap",
  "xAxisLabel",
  "yAxisLabel",
  "layout",
  "type",
  "legendPosition",
  "tooltipFormatter",
  "customTooltip",
  "colors",
  "wrapLabels",
] as const;
