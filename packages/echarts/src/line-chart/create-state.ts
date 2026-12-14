import type { EChartsType } from "echarts/core";
import type { Accessor } from "solid-js";

import { createMemo, omit } from "solid-js";

import type {
  EchartAxisPointerEvent,
  EchartSeriesClickEvent,
} from "../core/echart-types";
import type { EchartTheme } from "../core/theme";
import type {
  LineChartLocal,
  LineChartProps,
  LineChartState,
  TooltipProps,
} from "./types";

import { readName } from "../core/echart-types";
import { safeToString } from "../helpers/chart-builders";
import { DATA_ZERO, Y_AXIS_DEFAULT_WIDTH } from "../helpers/constants";
import { pickWithDefaults } from "../helpers/pick-defaults";
import { createTooltipRenderer } from "../helpers/tooltip";
import { buildLineOption } from "./line-chart-builders";

const DEFAULT_TICK_GAP = 5;

const LINE_CHART_LOCAL_KEYS = [
  "data",
  "index",
  "categories",
  "colors",
  "valueFormatter",
  "curveType",
  "allowDecimals",
  "tickGap",
  "legendPosition",
  "showXAxis",
  "showYAxis",
  "showGridLines",
  "showTooltip",
  "showLegend",
  "startEndOnly",
  "connectNulls",
  "autoMinValue",
  "minValue",
  "maxValue",
  "yAxisWidth",
  "xAxisLabel",
  "yAxisLabel",
  "tooltipFormatter",
  "customTooltip",
  "tooltipCallback",
  "onValueChange",
] as const;

function handleSeriesClickEvent(
  event: EchartSeriesClickEvent,
  local: LineChartLocal,
): void {
  local.onValueChange?.({
    categoryClicked: event.seriesName,
    eventType: "dot",
    ...local.data[event.dataIndex],
  });
}

function handleAxisPointerEvent(
  event: EchartAxisPointerEvent,
  local: LineChartLocal,
  colors: readonly string[],
): void {
  const idx = event.dataIndex;
  if (idx < DATA_ZERO || idx >= local.data.length) {
    return;
  }
  const dataPoint = local.data[idx];
  if (dataPoint === undefined) {
    return;
  }
  local.tooltipCallback?.({
    active: true,
    label: safeToString(dataPoint[local.index]),
    payload: local.categories.map((cat, catIdx) => ({
      category: cat,
      color: colors[catIdx % colors.length] ?? "",
      payload: dataPoint,
      value: Number(dataPoint[cat] ?? DATA_ZERO),
    })),
  });
}

function handleLegendSelectChangedEvent(
  rawEvent: unknown,
  local: LineChartLocal,
  instance: EChartsType,
): void {
  const eventName = readName(rawEvent) ?? "";
  local.onValueChange?.({
    categoryClicked: eventName,
    eventType: "category",
  });
  instance.dispatchAction({ type: "legendAllSelect" });
}

function buildEventMemos(
  local: LineChartLocal,
  theme: Accessor<EchartTheme>,
): Pick<
  LineChartState,
  "onSeriesClick" | "onAxisPointerUpdate" | "onGlobalOut"
> {
  const onSeriesClick = createMemo(() =>
    local.onValueChange === undefined
      ? undefined
      : (event: EchartSeriesClickEvent): void => {
          handleSeriesClickEvent(event, local);
        },
  );
  const onAxisPointerUpdate = createMemo(() =>
    local.tooltipCallback === undefined
      ? undefined
      : (event: EchartAxisPointerEvent): void => {
          handleAxisPointerEvent(
            event,
            local,
            local.colors ?? [...theme().palette],
          );
        },
  );
  const onGlobalOut = createMemo(() => {
    const notify = local.tooltipCallback;
    return notify === undefined
      ? undefined
      : (): void => {
          notify({
            active: false,
            label: "",
            payload: [] as TooltipProps["payload"],
          });
        };
  });
  return { onAxisPointerUpdate, onGlobalOut, onSeriesClick };
}

const LINE_CHART_DEFAULTS = {
  allowDecimals: true,
  autoMinValue: false,
  categories: [] as string[],
  connectNulls: false,
  curveType: "smooth" as const,
  legendPosition: "center" as const,
  showGridLines: true,
  showLegend: true,
  showTooltip: true,
  showXAxis: true,
  showYAxis: true,
  startEndOnly: false,
  tickGap: DEFAULT_TICK_GAP,
  valueFormatter: String,
  yAxisWidth: Y_AXIS_DEFAULT_WIDTH,
};

/**
 * Builds the reactive state of a line chart: defaulted props, the ECharts
 * option, the tooltip renderer and the event handlers that `Echart` needs.
 */
function createLineChartState(
  props: LineChartProps,
  theme: Accessor<EchartTheme>,
): LineChartState {
  const local = pickWithDefaults(
    props,
    LINE_CHART_LOCAL_KEYS,
    LINE_CHART_DEFAULTS,
  );
  const rest = omit(props, ...LINE_CHART_LOCAL_KEYS);
  const tooltipRenderer = createTooltipRenderer(() => ({
    customTooltip: local.customTooltip,
    data: local.data,
  }));
  const option = createMemo(() => buildLineOption(local, theme()));
  const handleInit = (instance: EChartsType): void => {
    if (local.onValueChange === undefined) {
      return;
    }
    const onLegendSelectChanged = (rawEvent: unknown): void => {
      handleLegendSelectChangedEvent(rawEvent, local, instance);
    };
    instance.on("legendselectchanged", onLegendSelectChanged);
  };
  return {
    handleInit,
    local,
    option,
    rest,
    tooltipRenderer,
    ...buildEventMemos(local, theme),
  };
}

export { createLineChartState };
