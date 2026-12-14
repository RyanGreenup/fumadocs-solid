import type { Accessor } from "solid-js";

import type { EchartTheme } from "../core/theme";
import type { ComboChartState } from "./combo-state-types";
import type { ComboChartProps } from "./types";

import { createTooltipRenderer } from "../helpers/tooltip";
import {
  buildComboAxisValues,
  buildComboColorMaps,
} from "./combo-chart-builders";
import { buildComboHandlersAndSelection } from "./combo-handlers";
import { buildComboChartMemo } from "./combo-memo";
import { splitComboProps } from "./combo-props";
import { createComboSignals } from "./combo-signals";

/** Builds the reactive state of the combo chart: signals, colors, event handlers, tooltip renderer and the ECharts option. */
function createComboChartState(
  props: ComboChartProps,
  theme: Accessor<EchartTheme>,
): ComboChartState {
  const { local, rest } = splitComboProps(props);
  const signals = createComboSignals();
  const colorMaps = buildComboColorMaps(local, theme);
  const { categoryData, valueAxisMin } = buildComboAxisValues(local);
  const tooltipRenderer = createTooltipRenderer(() => ({
    customTooltip: local.customTooltip,
    data: local.data,
  }));
  const {
    clearSelection,
    handleSeriesClick,
    handleAxisPointer,
    handleInit,
    handleGlobalOut,
  } = buildComboHandlersAndSelection(signals, colorMaps, local);
  const option = buildComboChartMemo({
    categoryData,
    colorMaps,
    local,
    signals,
    theme,
    valueAxisMin,
  });

  return {
    ...signals,
    ...colorMaps,
    categoryData,
    clearSelection,
    handleAxisPointer,
    handleGlobalOut,
    handleInit,
    handleSeriesClick,
    local,
    option,
    rest,
    tooltipRenderer,
    valueAxisMin,
  };
}

export { createComboChartState };
