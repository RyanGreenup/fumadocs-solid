import type { EChartsOption } from "echarts";
import type { Accessor } from "solid-js";

import { createMemo } from "solid-js";

import type { EchartTheme } from "../core/theme";
import type { ComboColorMaps } from "./combo-color-maps";
import type { ComboSignals } from "./combo-signals";

import { buildComboChartOption } from "./combo-chart-builders";

type BuildComboOptionConfig = Parameters<typeof buildComboChartOption>[0];

/** Inputs of `buildComboChartMemo`: the selection signals, color maps, category accessors, theme and props. */
interface ComboChartMemoParams {
  signals: ComboSignals;
  colorMaps: ComboColorMaps;
  categoryData: () => string[];
  theme: Accessor<EchartTheme>;
  valueAxisMin: () => number | "dataMin" | undefined;
  local: BuildComboOptionConfig["local"];
}

/** Creates the memo that rebuilds the ECharts option when the props, selection or theme change. */
function buildComboChartMemo({
  signals,
  colorMaps,
  categoryData,
  theme,
  valueAxisMin,
  local,
}: ComboChartMemoParams): Accessor<EChartsOption> {
  const option = createMemo((): EChartsOption =>
    buildComboChartOption({
      activeLegend: signals.activeLegend,
      activePoint: signals.activePoint,
      allCategories: colorMaps.allCategories,
      barColors: colorMaps.barColors,
      categoryData,
      colorByCategory: colorMaps.colorByCategory,
      lineColors: colorMaps.lineColors,
      local,
      // Read inside the memo so theme changes retrigger the option.
      theme: theme(),
      valueAxisMin,
    }),
  );
  return option;
}

export { buildComboChartMemo };
export type { ComboChartMemoParams };
