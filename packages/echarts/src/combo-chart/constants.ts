const DEFAULT_TICK_GAP = 5;

/** The default value of each combo chart prop that has one. */
/** The props of the combo chart that have a default value. */
interface ComboDefaults {
  allowDecimals: boolean;
  autoMinValue: boolean;
  enableBiaxial: boolean;
  legendPosition: "left" | "center" | "right";
  showGridLines: boolean;
  showLegend: boolean;
  showTooltip: boolean;
  showXAxis: boolean;
  startEndOnly: boolean;
  tickGap: number;
}

/** The default value of each combo chart prop that has one. */
const COMBO_DEFAULTS: ComboDefaults = {
  allowDecimals: true,
  autoMinValue: false,
  enableBiaxial: false,
  legendPosition: "right",
  showGridLines: true,
  showLegend: true,
  showTooltip: true,
  showXAxis: true,
  startEndOnly: false,
  tickGap: DEFAULT_TICK_GAP,
};

/** The props the combo chart reads itself; every other prop is passed on to `Echart`. */
const COMBO_SPLIT_KEYS = [
  "allowDecimals",
  "autoMinValue",
  "barSeries",
  "customTooltip",
  "data",
  "enableBiaxial",
  "index",
  "legendPosition",
  "lineSeries",
  "maxValue",
  "minValue",
  "onValueChange",
  "showGridLines",
  "showLegend",
  "showTooltip",
  "showXAxis",
  "startEndOnly",
  "tickGap",
  "tooltipCallback",
  "tooltipFormatter",
] as const;

export { COMBO_DEFAULTS, COMBO_SPLIT_KEYS };
export type { ComboDefaults };
