import type { JSX } from "@solidjs/web";

import type { EchartProps } from "../core/echart";
import type { BarChartProps } from "./types";

import { Echart } from "../core/echart";
import { useEchartTheme } from "../core/theme";
import { createBarChartState } from "./create-state";

/** The `Echart` props that the bar chart passes only when they are set. */
type BarChartEchartProps = Pick<
  EchartProps,
  "class" | "onSeriesClick" | "optionTransform" | "style" | "tooltipRenderer"
>;

/** Renders a bar chart from row data, with legend and bar selection, an optional custom tooltip and layout and stacking options. */
function BarChart(props: Readonly<BarChartProps>): JSX.Element {
  const theme = useEchartTheme();
  const state = createBarChartState(props, theme);
  const optionalProps = (): BarChartEchartProps => {
    const tooltipRenderer = state.tooltipRenderer();
    const onSeriesClick = state.seriesClickHandler();
    return {
      ...(props.optionTransform !== undefined && {
        optionTransform: props.optionTransform,
      }),
      ...(tooltipRenderer !== undefined && { tooltipRenderer }),
      ...(state.rest.class !== undefined && { class: state.rest.class }),
      ...(state.rest.style !== undefined && { style: state.rest.style }),
      ...(onSeriesClick !== undefined && { onSeriesClick }),
    };
  };

  return (
    <Echart
      option={state.option}
      onInit={(instance) => {
        state.handleInit(instance);
        props.onInit?.(instance);
      }}
      {...optionalProps()}
    />
  );
}

export { BarChart };
export type {
  BarChartCustomTooltipProps,
  BarChartEventProps,
  BarChartProps,
  BaseBarChartEventProps,
} from "./types";
