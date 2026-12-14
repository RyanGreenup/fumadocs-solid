import type { JSX } from "@solidjs/web";
import type { EChartsOption } from "echarts";
import type { EChartsType } from "echarts/core";
import type { Component } from "solid-js";

import type {
  EchartAxisPointerEvent,
  EchartCustomTooltipProps,
  EchartSeriesClickEvent,
  EchartTooltipFormatter,
  EchartTooltipRenderer,
} from "../core/echart";

/** Payload given to `onValueChange`: a dot click or a legend category click; undefined when nothing applies. */
type LineChartEventProps =
  | {
      eventType: "dot" | "category";
      categoryClicked: string;
      [key: string]: unknown;
    }
  | undefined;

/** Payload given to `tooltipCallback` as the axis pointer moves over the chart. */
interface TooltipProps {
  active: boolean;
  label: string;
  payload: {
    category: string;
    value: number;
    color: string;
    payload: Record<string, unknown>;
  }[];
}

/** Props that a custom tooltip component for the line chart receives. */
type LineChartCustomTooltipProps = EchartCustomTooltipProps;

/** Props of the `LineChart` component. */
interface LineChartProps<
  TRow extends Record<string, unknown> = Record<string, unknown>,
> {
  data: TRow[];
  optionTransform?: (option: EChartsOption) => EChartsOption;
  index: string;
  categories: string[];
  colors?: string[];
  valueFormatter?: (value: number) => string;
  curveType?: "linear" | "smooth" | "step" | "step-start" | "step-end";
  allowDecimals?: boolean;
  tickGap?: number;
  legendPosition?: "left" | "center" | "right";
  showXAxis?: boolean;
  showYAxis?: boolean;
  showGridLines?: boolean;
  showTooltip?: boolean;
  showLegend?: boolean;
  startEndOnly?: boolean;
  connectNulls?: boolean;
  autoMinValue?: boolean;
  minValue?: number;
  maxValue?: number;
  yAxisWidth?: number;
  xAxisLabel?: string;
  yAxisLabel?: string;
  tooltipFormatter?: EchartTooltipFormatter;
  customTooltip?: Component<LineChartCustomTooltipProps>;
  tooltipCallback?: (props: TooltipProps) => void;
  onValueChange?: (value: LineChartEventProps) => void;
  class?: string;
  style?: JSX.CSSProperties;
}

/** The `LineChartProps` that the chart state reads, with defaults applied. */
interface LineChartLocal {
  allowDecimals: boolean;
  autoMinValue: boolean;
  categories: string[];
  colors?: string[];
  connectNulls: boolean;
  curveType: "linear" | "smooth" | "step" | "step-start" | "step-end";
  data: Record<string, unknown>[];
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
  valueFormatter: (value: number) => string;
  xAxisLabel?: string;
  yAxisLabel?: string;
  yAxisWidth: number;
  customTooltip?: Component<LineChartCustomTooltipProps>;
  tooltipFormatter?: EchartTooltipFormatter;
  tooltipCallback?: (props: TooltipProps) => void;
  onValueChange?: (value: LineChartEventProps) => void;
}

/** What `createLineChartState` returns: the option, the tooltip and the event handlers for `Echart`. */
interface LineChartState {
  local: LineChartLocal;
  rest: { class?: string; style?: JSX.CSSProperties };
  tooltipRenderer: () => EchartTooltipRenderer | undefined;
  option: () => EChartsOption;
  handleInit: (instance: EChartsType) => void;
  onSeriesClick: () => ((event: EchartSeriesClickEvent) => void) | undefined;
  onAxisPointerUpdate: () =>
    | ((event: EchartAxisPointerEvent) => void)
    | undefined;
  onGlobalOut: () => (() => void) | undefined;
}

export type {
  LineChartCustomTooltipProps,
  LineChartEventProps,
  LineChartLocal,
  LineChartProps,
  LineChartState,
  TooltipProps,
};
