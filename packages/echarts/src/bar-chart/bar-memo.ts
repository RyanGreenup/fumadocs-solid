import type { EChartsOption } from "echarts";
import type { Accessor } from "solid-js";

import { createMemo } from "solid-js";

import type { EchartTheme } from "../core/theme";
import type { BarChartLocal, BarChartSignals, CategoryHelpers } from "./types";

import { buildBarChartOption } from "./bar-chart-builders";

interface BarMemo {
  option: Accessor<EChartsOption>;
  seriesClickHandler: Accessor<
    ((event: { dataIndex: number; seriesName: string }) => void) | undefined
  >;
}

interface BarMemoParams {
  signals: BarChartSignals;
  local: BarChartLocal;
  categoryHelpers: CategoryHelpers;
  handleSeriesClick: (event: { dataIndex: number; seriesName: string }) => void;
  theme: Accessor<EchartTheme>;
}

/** Creates the memoised ECharts option and the series click handler, which is absent when `onValueChange` is not set. */
export function buildBarChartMemo({
  signals,
  local,
  categoryHelpers,
  handleSeriesClick,
  theme,
}: BarMemoParams): BarMemo {
  const option = createMemo((): EChartsOption =>
    buildBarChartOption({
      activeBar: signals.activeBar,
      activeLegend: signals.activeLegend,
      categoryAxisLabelFormatter: categoryHelpers.categoryAxisLabelFormatter,
      categoryData: categoryHelpers.categoryData,
      local,
      theme: theme(),
    }),
  );
  const seriesClickHandler = createMemo(() =>
    local.onValueChange === undefined ? undefined : handleSeriesClick,
  );
  return { option, seriesClickHandler };
}
