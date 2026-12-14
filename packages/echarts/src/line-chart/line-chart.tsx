import type { JSX } from "@solidjs/web";

import type { EchartProps } from "../core/echart";
import type { LineChartProps } from "./types";

import { Echart } from "../core/echart";
import { useEchartTheme } from "../core/theme";
import { createLineChartState } from "./create-state";

/**
 * Line chart with optional dots, step curves, a legend, and click and
 * hover callbacks. Colors come from the ambient chart theme.
 */
function LineChart(props: Readonly<LineChartProps>): JSX.Element {
  const theme = useEchartTheme();
  const state = createLineChartState(props, theme);

  // Keys with no value are left out, so `Echart` sees them as not given
  const optionalProps = (): Partial<EchartProps> => {
    const tooltipRenderer = state.tooltipRenderer();
    const onSeriesClick = state.onSeriesClick();
    const onAxisPointerUpdate = state.onAxisPointerUpdate();
    const onGlobalOut = state.onGlobalOut();
    return {
      ...(props.optionTransform !== undefined && {
        optionTransform: props.optionTransform,
      }),
      ...(tooltipRenderer !== undefined && { tooltipRenderer }),
      ...(state.rest.class !== undefined && { class: state.rest.class }),
      ...(state.rest.style !== undefined && { style: state.rest.style }),
      ...(onSeriesClick !== undefined && { onSeriesClick }),
      ...(onAxisPointerUpdate !== undefined && { onAxisPointerUpdate }),
      ...(onGlobalOut !== undefined && { onGlobalOut }),
    };
  };

  return (
    <Echart
      option={state.option}
      onInit={state.handleInit}
      {...optionalProps()}
    />
  );
}

export { LineChart };
export type {
  LineChartCustomTooltipProps,
  LineChartEventProps,
  LineChartProps,
  TooltipProps,
} from "./types";
