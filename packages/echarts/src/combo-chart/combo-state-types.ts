import type { EChartsOption } from "echarts";
import type { Accessor } from "solid-js";

import type { EchartTooltipRenderer } from "../core/echart";
import type { ComboColorMaps } from "./combo-color-maps";
import type { ComboHandlersAndSelection } from "./combo-handlers";
import type { ComboLocalProps, ComboRestProps } from "./combo-props";
import type { ComboSignals } from "./combo-signals";

/** Everything `ComboChart` renders from: signals, color maps, handlers, the picked props and the option. */
interface ComboChartState
  extends ComboSignals, ComboColorMaps, ComboHandlersAndSelection {
  categoryData: () => string[];
  local: ComboLocalProps;
  option: Accessor<EChartsOption>;
  rest: ComboRestProps;
  tooltipRenderer: () => EchartTooltipRenderer | undefined;
  valueAxisMin: () => number | "dataMin" | undefined;
}

export type { ComboChartState };
