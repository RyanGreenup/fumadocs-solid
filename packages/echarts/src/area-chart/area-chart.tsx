import type { JSX } from "@solidjs/web";
import type { EChartsOption } from "echarts";
import type { Accessor, Component } from "solid-js";

import { createMemo, merge, omit } from "solid-js";

import type {
  EchartCustomTooltipProps,
  EchartProps,
  EchartTooltipFormatter,
} from "../core/echart";
import type { EchartTheme } from "../core/theme";
import type {
  AreaChartHandlerBindings,
  AreaHandlers,
} from "./area-chart-handlers";
import type { AreaChartEventProps, TooltipCallbackProps } from "./types";

import { Echart } from "../core/echart";
import { useEchartTheme } from "../core/theme";
import { pickWithDefaults } from "../helpers/pick-defaults";
import { createTooltipRenderer } from "../helpers/tooltip";
import { buildAreaChartOption } from "./area-chart-builders";
import {
  buildEchartExtras,
  createAreaChartHandlers,
  resolveAreaHandlerBindings,
} from "./area-chart-handlers";

/** Props passed to a custom tooltip component. */
type CustomTooltipProps = EchartCustomTooltipProps;

/** Props of the `AreaChart` component. */
interface AreaChartProps<
  TData extends Record<string, unknown> = Record<string, unknown>,
> {
  data: TData[];
  optionTransform?: (option: EChartsOption) => EChartsOption;
  index: string;
  categories?: string[];
  colors?: string[];
  valueFormatter?: (value: number) => string;
  type?: "default" | "stacked" | "percent";
  fill?: "gradient" | "solid" | "none";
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
  customTooltip?: Component<CustomTooltipProps>;
  tooltipCallback?: (props: TooltipCallbackProps) => void;
  onValueChange?: (value: AreaChartEventProps) => void;
  class?: string;
  style?: JSX.CSSProperties;
}

interface AreaChartState {
  merged: () => AreaChartProps;
  local: () => AreaChartLocal;
  rest: () => Omit<AreaChartProps, (typeof AREA_SPLIT_KEYS)[number]>;
  tooltipRenderer: () => ReturnType<typeof createTooltipRenderer>;
  handlers: () => AreaHandlers;
  option: () => EChartsOption;
}

const DEFAULT_TICK_GAP = 5;
const DEFAULT_Y_AXIS_WIDTH = 56;

const AREA_CHART_DEFAULTS = {
  allowDecimals: true,
  autoMinValue: false,
  categories: [] as string[],
  connectNulls: false,
  curveType: "smooth" as const,
  fill: "gradient" as const,
  legendPosition: "center" as const,
  showGridLines: true,
  showLegend: true,
  showTooltip: true,
  showXAxis: true,
  showYAxis: true,
  startEndOnly: false,
  tickGap: DEFAULT_TICK_GAP,
  valueFormatter: String,
  yAxisWidth: DEFAULT_Y_AXIS_WIDTH,
};

const AREA_SPLIT_KEYS = [
  "allowDecimals",
  "autoMinValue",
  "categories",
  "colors",
  "connectNulls",
  "curveType",
  "customTooltip",
  "data",
  "fill",
  "index",
  "legendPosition",
  "maxValue",
  "minValue",
  "onValueChange",
  "showGridLines",
  "showLegend",
  "showTooltip",
  "showXAxis",
  "showYAxis",
  "startEndOnly",
  "tickGap",
  "tooltipCallback",
  "tooltipFormatter",
  "type",
  "valueFormatter",
  "xAxisLabel",
  "yAxisWidth",
  "yAxisLabel",
] as const;

interface AreaChartLocal {
  allowDecimals: boolean;
  autoMinValue: boolean;
  categories: string[];
  colors?: string[];
  connectNulls: boolean;
  curveType: NonNullable<AreaChartProps["curveType"]>;
  customTooltip?: NonNullable<AreaChartProps["customTooltip"]>;
  data: Record<string, unknown>[];
  fill: NonNullable<AreaChartProps["fill"]>;
  index: string;
  legendPosition: NonNullable<AreaChartProps["legendPosition"]>;
  maxValue?: number;
  minValue?: number;
  onValueChange?: NonNullable<AreaChartProps["onValueChange"]>;
  showGridLines: boolean;
  showLegend: boolean;
  showTooltip: boolean;
  showXAxis: boolean;
  showYAxis: boolean;
  startEndOnly: boolean;
  tickGap: number;
  tooltipCallback?: NonNullable<AreaChartProps["tooltipCallback"]>;
  tooltipFormatter?: NonNullable<AreaChartProps["tooltipFormatter"]>;
  type?: NonNullable<AreaChartProps["type"]>;
  valueFormatter: (value: number) => string;
  xAxisLabel?: string;
  yAxisLabel?: string;
  yAxisWidth: number;
}

function createAreaChartState(
  props: AreaChartProps,
  theme: Accessor<EchartTheme>,
): AreaChartState {
  const local: AreaChartLocal = pickWithDefaults(
    props,
    AREA_SPLIT_KEYS,
    AREA_CHART_DEFAULTS,
  );
  const rest = omit(props, ...AREA_SPLIT_KEYS);
  const merged = merge(props, local);

  const tooltipRenderer = createTooltipRenderer(() => ({
    customTooltip: local.customTooltip,
    data: local.data,
  }));

  const handlers = createAreaChartHandlers({
    getCategories: () => local.categories,
    getColors: () => local.colors ?? [...theme().palette],
    getData: () => local.data,
    getIndex: () => local.index,
    onValueChange: () => local.onValueChange,
    tooltipCallback: () => local.tooltipCallback,
  });
  const option = createMemo((): EChartsOption =>
    buildAreaChartOption(local, theme()),
  );

  return {
    handlers: () => handlers,
    local: () => local,
    merged: () => merged,
    option,
    rest: () => rest,
    tooltipRenderer: () => tooltipRenderer,
  };
}

/** Area chart: one filled line per category over a shared index axis, with optional click, legend and tooltip callbacks. */
function AreaChart(props: Readonly<AreaChartProps>): JSX.Element {
  const theme = useEchartTheme();
  const state = createAreaChartState(props, theme);
  const rest = state.rest();
  // A function, so the callbacks are read where the bindings are used
  const bindings = (): AreaChartHandlerBindings =>
    resolveAreaHandlerBindings(state.local(), state.handlers());
  const extras = (): Omit<EchartProps, "option"> =>
    buildEchartExtras(
      {
        class: rest.class,
        optionTransform: props.optionTransform,
        style: rest.style,
      },
      state.tooltipRenderer()(),
      bindings(),
    );

  return (
    <>
      <Echart option={state.option} {...extras()} />
    </>
  );
}

export { AreaChart };
export type { AreaChartProps, CustomTooltipProps };
export type { AreaChartEventProps, TooltipCallbackProps } from "./types";
