import type { EChartsType } from "echarts/core";

import type {
  BarChartEventProps,
  BarChartLocal,
  BarChartSignals,
  CategoryHelpers,
} from "./types";

import { createBarChartHandlers } from "./bar-chart-handler-builders";
import { LAST_INDEX_OFFSET, safeToString, ZERO } from "./constants";

/** Builds the category list and the axis label formatter, which can thin the labels to the first and last. */
function buildCategoryHelpers(local: BarChartLocal): CategoryHelpers {
  const categoryData = (): string[] =>
    local.data.map((item) => safeToString(item[local.index]));
  const categoryAxisLabelFormatter = (value: string, index: number): string => {
    if (!local.startEndOnly) {
      return value;
    }
    if (index === ZERO || index === categoryData().length - LAST_INDEX_OFFSET) {
      return value;
    }
    return "";
  };
  return { categoryAxisLabelFormatter, categoryData };
}

/** The handlers a bar chart wires to its ECharts instance. */
interface BarHandlersAndSelection {
  clearSelection: () => void;
  handleInit: (instance: EChartsType) => void;
  handleSeriesClick: (event: { dataIndex: number; seriesName: string }) => void;
}

/** Builds the selection clearing, series click and init handlers that report selections through `onValueChange`. */
function buildBarHandlersAndSelection(
  signals: BarChartSignals,
  local: BarChartLocal,
): BarHandlersAndSelection {
  const clearSelection = (): void => {
    signals.setActiveLegend(undefined);
    signals.setActiveBar(undefined);

    const cleared: BarChartEventProps = undefined;
    local.onValueChange?.(cleared);
  };
  const { handleSeriesClick, handleInit } = createBarChartHandlers({
    activeBar: signals.activeBar,
    activeLegend: signals.activeLegend,
    clearSelection,
    data: () => local.data,
    onValueChange: () => local.onValueChange,
    setActiveBar: signals.setActiveBar,
    setActiveLegend: signals.setActiveLegend,
  });
  return { clearSelection, handleInit, handleSeriesClick };
}

export { buildBarHandlersAndSelection, buildCategoryHelpers };
