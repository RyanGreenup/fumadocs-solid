// Charts
export {
  AreaChart,
  BarChart,
  Chart,
  ComboChart,
  DonutChart,
  LineChart,
  SparkAreaChart,
  SparkBarChart,
  SparkLineChart,
} from "./chart";
export type {
  AreaChartProps,
  BarChartProps,
  ChartField,
  ChartFieldDefinition,
  ChartFieldKey,
  ChartFieldType,
  ChartLayer,
  ChartMark,
  ChartProps,
  ChartValueChangeEvent,
  ComboChartProps,
  DonutChartProps,
  LineChartProps,
  SparkChartProps,
} from "./chart";
// Theming
export { cssColorToHex } from "./core/color-to-hex";
export { createResolvedCssVars } from "./core/css-vars";
export { buildTokenTheme, useTokenTheme } from "./core/token-theme";
// Core
export { buildSeriesTooltipRenderer, Echart } from "./core/echart";

export type {
  EchartAxisPointerEvent,
  EchartCustomTooltipPayloadItem,
  EchartCustomTooltipProps,
  EchartProps,
  EchartSeriesClickEvent,
  EchartTooltipFormatter,
  EchartTooltipParams,
  EchartTooltipRenderer,
} from "./core/echart";
export {
  DEFAULT_ECHART_THEME,
  EchartThemeProvider,
  useEchartTheme,
} from "./core/theme";
export type {
  EchartTheme,
  EchartThemeProviderProps,
  EchartTooltipColors,
} from "./core/theme";
// Helpers
export { NAMED_COLORS, resolveColor } from "./helpers/resolve-color";
export type { ColorResolveOptions } from "./helpers/resolve-color";
export { formatTooltipValue } from "./helpers/tooltip";

// Re-exported echarts types so consumers never import echarts directly
export type { EChartsOption, SetOptionOpts } from "echarts";
export type { ECharts, EChartsType } from "echarts/core";
// Flame chart
export {
  COLOR_SCHEME_GRADIENTS,
  diffScale,
  getBarColorByPackage,
} from "./flame-chart/bar-colors";
export { CollapsedMap } from "./flame-chart/collapsed-map";
export { FlameGraphDataContainer } from "./flame-chart/data-container";
export type { SandwichLevels } from "./flame-chart/data-container";
export { FlameChart } from "./flame-chart/flame-chart";
export type { FlameChartProps } from "./flame-chart/flame-chart";
export { foldedToFrame } from "./flame-chart/folded-stacks";
export type { FoldedStacksInput } from "./flame-chart/folded-stacks";
export {
  formatValue,
  getProfilePercentage,
  valueText,
} from "./flame-chart/format-value";
export { rgbCss } from "./flame-chart/rgb-color";
export type { Rgb } from "./flame-chart/rgb-color";
export type {
  CollapsedConfig,
  ColorScheme,
  DisplayValue,
  FlameBarEvent,
  FlameDirection,
  FlameFrame,
  FlameUnit,
  LevelItem,
  SymbolLabel,
  TextAlign,
} from "./flame-chart/types";
export { createFlameTheme } from "./flame-chart/flame-theme";
export type { FlameTheme } from "./flame-chart/flame-theme";
