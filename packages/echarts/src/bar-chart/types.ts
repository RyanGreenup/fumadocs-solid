import type { JSX } from "@solidjs/web";
import type { EChartsOption } from "echarts";
import type { EChartsType } from "echarts/core";
import type { Component } from "solid-js";

import type {
  EchartCustomTooltipProps,
  EchartTooltipFormatter,
  EchartTooltipRenderer,
} from "../core/echart";

export interface BaseBarChartEventProps {
  eventType: "category" | "bar";
  categoryClicked: string;
  [key: string]: unknown;
}

export type BarChartEventProps = BaseBarChartEventProps | undefined;

export type BarChartCustomTooltipProps = EchartCustomTooltipProps;

export interface BarChartProps<
  TData extends Record<string, unknown> = Record<string, unknown>,
> {
  data: TData[];
  index: string;
  /** Called once after the underlying ECharts instance is created. */
  onInit?: (instance: EChartsType) => void;
  optionTransform?: (option: EChartsOption) => EChartsOption;
  categories: string[];
  valueFormatter?: (value: number) => string;
  startEndOnly?: boolean;
  showXAxis?: boolean;
  showYAxis?: boolean;
  showGridLines?: boolean;
  yAxisWidth?: number;
  intervalType?: "preserveStartEnd" | "equidistantPreserveStart";
  showTooltip?: boolean;
  showLegend?: boolean;
  autoMinValue?: boolean;
  minValue?: number;
  maxValue?: number;
  allowDecimals?: boolean;
  onValueChange?: (value: BarChartEventProps) => void;
  enableLegendSlider?: boolean;
  tickGap?: number;
  barCategoryGap?: string | number;
  xAxisLabel?: string;
  yAxisLabel?: string;
  layout?: "vertical" | "horizontal";
  type?: "default" | "stacked";
  legendPosition?: "left" | "center" | "right";

  tooltipFormatter?: EchartTooltipFormatter;
  customTooltip?: Component<BarChartCustomTooltipProps>;
  class?: string;
  style?: JSX.CSSProperties;
  colors?: string[];
  wrapLabels?: number;
}

export interface BarChartLocal {
  data: Record<string, unknown>[];
  index: string;
  categories: string[];
  valueFormatter: (value: number) => string;
  startEndOnly: boolean;
  showXAxis: boolean;
  showYAxis: boolean;
  showGridLines: boolean;
  yAxisWidth: number;
  intervalType: "preserveStartEnd" | "equidistantPreserveStart";
  showTooltip: boolean;
  showLegend: boolean;
  autoMinValue: boolean;
  minValue?: number;
  maxValue?: number;
  allowDecimals: boolean;
  onValueChange?: (value: BarChartEventProps) => void;
  enableLegendSlider: boolean;
  tickGap: number;
  wrapLabels?: number;
  barCategoryGap?: string | number;
  xAxisLabel?: string;
  yAxisLabel?: string;
  layout: "vertical" | "horizontal";
  type: "default" | "stacked";
  legendPosition: "left" | "center" | "right";

  tooltipFormatter?: EchartTooltipFormatter;
  customTooltip?: Component<BarChartCustomTooltipProps>;
  colors?: string[];
}

export interface BarChartState {
  local: BarChartLocal;
  rest: {
    class?: string;
    style?: JSX.CSSProperties;
  };
  activeLegend: () => string | undefined;
  setActiveLegend: (value: string | undefined) => void;
  activeBar: () =>
    | {
        dataIndex: number;
        seriesName: string;
      }
    | undefined;
  setActiveBar: (
    value:
      | {
          dataIndex: number;
          seriesName: string;
        }
      | undefined,
  ) => void;
  clearSelection: () => void;
  categoryData: () => string[];
  categoryAxisLabelFormatter: (value: string, index: number) => string;
  tooltipRenderer: () => EchartTooltipRenderer | undefined;
  handleSeriesClick: (event: { dataIndex: number; seriesName: string }) => void;
  handleInit: (instance: EChartsType) => void;
  option: () => EChartsOption;
  seriesClickHandler: () =>
    | ((event: { dataIndex: number; seriesName: string }) => void)
    | undefined;
}

export interface BarChartSignals {
  activeLegend: () => string | undefined;
  setActiveLegend: (value: string | undefined) => void;
  activeBar: () => { dataIndex: number; seriesName: string } | undefined;
  setActiveBar: (
    value: { dataIndex: number; seriesName: string } | undefined,
  ) => void;
}

export interface CategoryHelpers {
  categoryData: () => string[];
  categoryAxisLabelFormatter: (value: string, index: number) => string;
}
