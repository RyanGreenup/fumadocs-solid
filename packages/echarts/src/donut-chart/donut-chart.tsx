import type { JSX } from "@solidjs/web";
import type { EChartsOption, PieSeriesOption } from "echarts";
import type { EChartsType } from "echarts/core";
import type { Accessor } from "solid-js";

import { createMemo, createSignal, merge, omit } from "solid-js";

import type {
  EchartCustomTooltipProps,
  EchartProps,
  EchartSeriesClickEvent,
} from "../core/echart";
import type { EchartTheme } from "../core/theme";

import { Echart } from "../core/echart";
import { useEchartTheme } from "../core/theme";
import { safeToString } from "../helpers/chart-builders";
import { pickWithDefaults } from "../helpers/pick-defaults";
import {
  attachMouseListeners,
  buildColorScale,
  buildDonutOption,
  buildSeriesData,
} from "./donut-chart-builders";

/** Props passed to the `tooltipCallback` of a chart. */
type TooltipProps = EchartCustomTooltipProps;

/** Payload for `onValueChange`: the clicked sector, or undefined when cleared. */
type DonutChartEventProps =
  | {
      eventType: "sector";
      categoryClicked: string;
      [key: string]: unknown;
    }
  | undefined;

/** Props for {@link DonutChart}. */
interface DonutChartProps<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  data: T[];
  optionTransform?: (option: EChartsOption) => EChartsOption;
  category: string;
  value: string;
  variant?: "donut" | "pie";
  showLabel?: boolean;
  showLegend?: boolean;
  colors?: string[];
  valueFormatter?: (value: number) => string;
  onValueChange?: (value: DonutChartEventProps) => void;
  tooltipCallback?: (props: TooltipProps) => void;
  class?: string;
  style?: JSX.CSSProperties;
}

interface SeriesClickConfig {
  activeIndex: () => number | undefined;
  category: () => string;
  data: () => Record<string, unknown>[];
  onValueChange: () => DonutChartProps["onValueChange"];
  setActiveIndex: (value: number | undefined) => void;
}

interface DonutChartState {
  merged: DonutChartProps;
  local: Pick<DonutChartProps, (typeof DONUT_LOCAL_KEYS)[number]>;
  rest: Omit<DonutChartProps, (typeof DONUT_LOCAL_KEYS)[number]>;

  activeIndex: () => number | undefined;
  setActiveIndex: (value: number | undefined) => void;

  colorScale: () => string[];
  seriesData: () => NonNullable<PieSeriesOption["data"]>;
  option: () => EChartsOption;

  handleSeriesClick: (event: EchartSeriesClickEvent) => void;
  handleInit: (instance: EChartsType) => void;
  handleGlobalOut: () => void;
}

const defaultValueFormatter = (value: number): string =>
  new Intl.NumberFormat("en-US").format(value);

function fireDonutSelect(
  cfg: SeriesClickConfig,
  onValueChange: NonNullable<DonutChartProps["onValueChange"]>,
  event: EchartSeriesClickEvent,
): void {
  const idx = event.dataIndex;
  cfg.setActiveIndex(idx);
  const dp = cfg.data()[idx];
  if (dp === undefined) {
    return;
  }
  onValueChange({
    categoryClicked: safeToString(event.name ?? dp[cfg.category()] ?? ""),
    eventType: "sector",
    ...dp,
  });
}

function handleDonutSeriesClick(
  cfg: SeriesClickConfig,
): (event: EchartSeriesClickEvent) => void {
  return (event: EchartSeriesClickEvent): void => {
    const onValueChange = cfg.onValueChange();
    if (!onValueChange) {
      return;
    }
    if (cfg.activeIndex() === event.dataIndex) {
      cfg.setActiveIndex(undefined);
      const cleared: DonutChartEventProps = undefined;
      onValueChange(cleared);
      return;
    }
    fireDonutSelect(cfg, onValueChange, event);
  };
}

const DONUT_DEFAULTS = {
  showLabel: false,
  showLegend: false,
  valueFormatter: defaultValueFormatter,
  variant: "donut" as const,
};

const DONUT_LOCAL_KEYS = [
  "category",
  "colors",
  "data",
  "onValueChange",
  "showLabel",
  "showLegend",
  "tooltipCallback",
  "value",
  "valueFormatter",
  "variant",
] as const;

function createDonutHandlers(
  local: Pick<DonutChartProps, (typeof DONUT_LOCAL_KEYS)[number]>,
  activeIndex: () => number | undefined,
  setActiveIndex: (value: number | undefined) => void,
): Pick<
  DonutChartState,
  "handleGlobalOut" | "handleInit" | "handleSeriesClick"
> {
  return {
    handleGlobalOut: (): void => {
      local.tooltipCallback?.({ active: false, label: "", payload: [] });
    },
    handleInit: (instance: EChartsType): void => {
      if (local.tooltipCallback) {
        attachMouseListeners(instance, local);
      }
    },
    handleSeriesClick: handleDonutSeriesClick({
      activeIndex,
      category: () => local.category,
      data: () => local.data,
      onValueChange: () => local.onValueChange,
      setActiveIndex,
    }),
  };
}

function createDonutChartState(
  donutChartProps: DonutChartProps,
  theme: Accessor<EchartTheme>,
): DonutChartState {
  const local = pickWithDefaults(
    donutChartProps,
    DONUT_LOCAL_KEYS,
    DONUT_DEFAULTS,
  );
  const rest = omit(donutChartProps, ...DONUT_LOCAL_KEYS);
  const merged = merge(donutChartProps, local);
  const [activeIndex, setActiveIndex] = createSignal<number | undefined>();

  const colorScale = createMemo(() =>
    buildColorScale(local.data, local.colors, theme()),
  );
  const seriesData = createMemo(() =>
    buildSeriesData({
      active: activeIndex(),
      category: local.category,
      colorScale: colorScale(),
      data: local.data,
      valueKey: local.value,
    }),
  );
  const option = createMemo(() =>
    buildDonutOption({
      colorScale: colorScale(),
      seriesData: seriesData(),
      showLabel: local.showLabel,
      showLegend: local.showLegend,
      valueFormatter: local.valueFormatter,
      variant: local.variant,
    }),
  );

  const handlers = createDonutHandlers(
    local,
    activeIndex,
    (value: number | undefined): void => {
      setActiveIndex(value);
    },
  );

  return {
    activeIndex,
    colorScale,
    local,
    merged,
    option,
    rest,
    seriesData,
    setActiveIndex: (value: number | undefined): void => {
      setActiveIndex(value);
    },
    ...handlers,
  };
}

/**
 * A donut or pie chart with click-to-select sectors, an optional legend and
 * hover tooltips reported through `tooltipCallback`.
 * @param donutChartProps - Chart data, column names and display options.
 * @returns The rendered chart element.
 */
function DonutChart(donutChartProps: Readonly<DonutChartProps>): JSX.Element {
  const theme = useEchartTheme();
  const state = createDonutChartState(donutChartProps, theme);
  const optionalProps = (): Pick<
    EchartProps,
    "class" | "optionTransform" | "style"
  > => ({
    ...(donutChartProps.optionTransform !== undefined && {
      optionTransform: donutChartProps.optionTransform,
    }),
    ...(state.rest.class !== undefined && { class: state.rest.class }),
    ...(state.rest.style !== undefined && { style: state.rest.style }),
  });
  return (
    <Echart
      option={state.option}
      {...optionalProps()}
      onInit={state.handleInit}
      onSeriesClick={state.handleSeriesClick}
      onGlobalOut={state.handleGlobalOut}
    />
  );
}

export { DonutChart };
export type { DonutChartEventProps, DonutChartProps, TooltipProps };
