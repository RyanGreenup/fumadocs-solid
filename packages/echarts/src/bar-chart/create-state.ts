import type { Accessor } from "solid-js";

import { omit } from "solid-js";

import type { EchartTheme } from "../core/theme";
import type { BarChartProps, BarChartState } from "./types";

import { pickWithDefaults } from "../helpers/pick-defaults";
import { createTooltipRenderer } from "../helpers/tooltip";
import {
  buildBarHandlersAndSelection,
  buildCategoryHelpers,
} from "./bar-handlers";
import { buildBarChartMemo } from "./bar-memo";
import { createBarChartSignals } from "./bar-signals";
import { BAR_CHART_DEFAULTS, BAR_SPLIT_KEYS } from "./constants";

/** Creates the reactive state of a bar chart: picked props with defaults, selection signals, handlers and the ECharts option. */
export function createBarChartState(
  props: BarChartProps,
  theme: Accessor<EchartTheme>,
): BarChartState {
  const local = pickWithDefaults(props, BAR_SPLIT_KEYS, BAR_CHART_DEFAULTS);
  const rest = omit(props, ...BAR_SPLIT_KEYS);
  const signals = createBarChartSignals();
  const categoryHelpers = buildCategoryHelpers(local);
  const tooltipRenderer = createTooltipRenderer(() => ({
    customTooltip: local.customTooltip,
    data: local.data,
  }));
  const { clearSelection, handleSeriesClick, handleInit } =
    buildBarHandlersAndSelection(signals, local);
  const { option, seriesClickHandler } = buildBarChartMemo({
    categoryHelpers,
    handleSeriesClick,
    local,
    signals,
    theme,
  });

  return {
    ...signals,
    ...categoryHelpers,
    clearSelection,
    handleInit,
    handleSeriesClick,
    local,
    option,
    rest,
    seriesClickHandler,
    tooltipRenderer,
  };
}
