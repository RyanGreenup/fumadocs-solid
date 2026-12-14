import type { JSX } from "@solidjs/web";
import type { EChartsOption, SetOptionOpts } from "echarts";
import type { ECharts } from "echarts/core";
import type { Accessor } from "solid-js";

import { merge } from "solid-js";

import type { EchartTooltipRenderer } from "./echart-tooltip";
import type {
  EchartAxisPointerEvent,
  EchartSeriesClickEvent,
} from "./echart-types";

import { createEchartState } from "./echart-lifecycle";
import { initEcharts, registerEchartsModules } from "./echart-modules";
import { useEchartTheme } from "./theme";
import { applyThemeText } from "./theme-text";

/** Props of the low-level `Echart` host. */
interface EchartProps {
  /** Accessor returning the ECharts option. Must be a function to preserve reactivity. */
  option: Accessor<EChartsOption>;
  /** Theme name or object. Init-only -- changes after mount require remount. */
  theme?: string | object;
  class?: string;
  style?: JSX.CSSProperties;
  width?: number;
  height?: number;
  /** Passed to setOption -- controls merge behaviour, animation, etc. */
  setOptionOpts?: SetOptionOpts;
  /** Transform the completed native option immediately before rendering. */
  optionTransform?: (option: EChartsOption) => EChartsOption;
  /** Replay entrance animation after initial resize settles (default: true). */
  animateOnMount?: boolean;
  /** Called once after the chart instance is created. Use for advanced/custom event registration. */
  onInit?: (instance: ECharts) => void;
  /** Fired when a series element (dot, bar, etc.) is clicked. */
  onSeriesClick?: (event: EchartSeriesClickEvent) => void;
  /** Fired when the axis pointer (tooltip crosshair) moves to a new data point. */
  onAxisPointerUpdate?: (event: EchartAxisPointerEvent) => void;
  /** Fired when the mouse leaves the chart area entirely. */
  onGlobalOut?: () => void;
  /**
   * SolidJS render function for custom tooltips. Echart handles mounting the
   * component into a detached DOM node and disposing previous renders on each
   * tooltip update. When provided, the tooltip is auto-configured with
   * transparent background and no border/padding -- overriding any
   * tooltip.formatter in the option.
   */
  tooltipRenderer?: EchartTooltipRenderer;
}

/**
 * ECharts host. Owns instance lifecycle, resize handling, and reactive
 *  option updates. Colors come from the ambient chart theme (the
 *  design-system tokens unless an EchartThemeProvider overrides them); the
 *  root exposes the rs-echart class hook and only structural styles.
 */
function Echart(eprops: Readonly<EchartProps>): JSX.Element {
  registerEchartsModules();
  const theme = useEchartTheme();
  // Canvas text does not inherit CSS color, so fill it in from the theme
  const themed = merge(eprops, {
    option: (): EChartsOption =>
      applyThemeText(eprops.option(), theme().textColor),
  });
  const state = createEchartState({
    eprops: themed,
    initEcharts,
    tooltipColors: () => theme().tooltip,
  });

  return (
    <div
      class={["rs-echart", eprops.class]}
      // Fill the parent: the canvas takes its size from this element, and
      // with no height of its own it would be zero pixels tall
      style={{
        height: "100%",
        position: "relative",
        width: "100%",
        ...eprops.style,
      }}
      ref={state.setContainerRef}
    />
  );
}

export { Echart };
export type { EchartProps };
export { buildSeriesTooltipRenderer } from "./echart-tooltip";
export type {
  EchartCustomTooltipPayloadItem,
  EchartCustomTooltipProps,
  EchartTooltipRenderer,
} from "./echart-tooltip";
export type {
  EchartAxisPointerEvent,
  EchartSeriesClickEvent,
  EchartTooltipFormatter,
  EchartTooltipParams,
} from "./echart-types";
