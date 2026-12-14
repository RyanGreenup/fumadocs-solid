import type { JSX } from "@solidjs/web";
import type { EChartsOption } from "echarts";
import type { Component } from "solid-js";

import type {
  EchartCustomTooltipProps,
  EchartTooltipFormatter,
} from "../core/echart";

export type TooltipProps = EchartCustomTooltipProps;

export type ComboChartEventProps =
  | {
      eventType: "bar" | "line" | "category";
      categoryClicked: string;
      [key: string]: unknown;
    }
  | undefined;

export interface ComboSeriesConfig {
  /**
   * The categories of this group that are drawn as filled areas. Only the
   * line group reads it.
   */
  areaCategories?: readonly string[];
  categories: string[];
  /**
   * One color per category, by position. An `undefined` entry takes the
   * next theme color.
   */
  colors?: readonly (string | undefined)[];
  showYAxis?: boolean;
  valueFormatter?: (value: number) => string;
  yAxisLabel?: string;
  yAxisWidth?: number;
}

export interface ComboChartProps<
  TData extends Record<string, unknown> = Record<string, unknown>,
> {
  data: TData[];
  optionTransform?: (option: EChartsOption) => EChartsOption;
  index: string;
  barSeries: ComboSeriesConfig;
  lineSeries: ComboSeriesConfig;
  allowDecimals?: boolean;
  autoMinValue?: boolean;
  class?: string;
  customTooltip?: Component<TooltipProps>;
  enableBiaxial?: boolean;
  legendPosition?: "left" | "center" | "right";
  maxValue?: number;
  minValue?: number;
  onValueChange?: (value?: ComboChartEventProps) => void;
  showGridLines?: boolean;
  showLegend?: boolean;
  showTooltip?: boolean;
  showXAxis?: boolean;
  startEndOnly?: boolean;
  style?: JSX.CSSProperties;
  tickGap?: number;
  tooltipCallback?: (props: TooltipProps) => void;

  tooltipFormatter?: EchartTooltipFormatter;
}
