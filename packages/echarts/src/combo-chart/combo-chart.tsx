import type { JSX } from "@solidjs/web";

import type { EchartProps } from "../core/echart";
import type { ComboChartProps } from "./types";

import { Echart } from "../core/echart";
import { useEchartTheme } from "../core/theme";
import { createComboChartState } from "./create-state";

/**
 * Combo chart: bars and lines on one category axis, with an optional second
 * value axis, selection callbacks and a custom tooltip. Colors come from the
 * ambient chart theme.
 */
function ComboChart(props: Readonly<ComboChartProps>): JSX.Element {
  const theme = useEchartTheme();
  const state = createComboChartState(props, theme);

  // Keys with no value are left out, so `Echart` sees them as not given
  const optionalProps = (): Partial<EchartProps> => {
    const tooltipRenderer = state.tooltipRenderer();
    return {
      ...(props.optionTransform !== undefined && {
        optionTransform: props.optionTransform,
      }),
      ...(tooltipRenderer !== undefined && { tooltipRenderer }),
      ...(state.rest.class !== undefined && { class: state.rest.class }),
      ...(state.rest.style !== undefined && { style: state.rest.style }),
    };
  };

  return (
    <Echart
      option={state.option}
      onSeriesClick={state.handleSeriesClick}
      onAxisPointerUpdate={state.handleAxisPointer}
      onGlobalOut={state.handleGlobalOut}
      onInit={state.handleInit}
      {...optionalProps()}
    />
  );
}

export { ComboChart };
export type {
  ComboChartEventProps,
  ComboChartProps,
  TooltipProps,
} from "./types";
