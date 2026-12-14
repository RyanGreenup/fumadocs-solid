import type { JSX } from "@solidjs/web";
import type { SetOptionOpts } from "echarts";
import type { EChartsType } from "echarts/core";

import { createSignal, onCleanup, onSettled, Show, untrack } from "solid-js";

import type { FlameChartProps } from "./flame-chart-types";

import { Echart } from "../core/echart";
import { attachFlameListeners } from "./flame-chart-events";
import { createFlameChartState } from "./flame-chart-state";
import { createPixelRatio } from "./flame-theme";

// Merge each update into the last one. The host replaces the option by
// default, which would redraw the bars instead of moving them
const MERGE_UPDATES: SetOptionOpts = { notMerge: false };

/**
 * A flame graph of one tree, drawn on a canvas: a bar per call, as wide as
 * its share of the view, with callees stacked below their caller.
 *
 * It takes the full width of its parent and sets its own height from the
 * depth of the tree. Focus, zoom and collapsing are the caller's state: the
 * chart reports clicks and hovers, and animates to whatever it is given.
 */
function FlameChart(props: Readonly<FlameChartProps>): JSX.Element {
  const pixelRatio = createPixelRatio();
  const [width, setWidth] = createSignal(0);
  const frame: { element?: HTMLDivElement } = {};
  const observer = new ResizeObserver(() => {
    setWidth(frame.element?.clientWidth ?? 0);
  });
  onSettled(() => {
    if (frame.element !== undefined) {
      observer.observe(frame.element);
    }
  });
  onCleanup(() => {
    observer.disconnect();
  });
  const state = createFlameChartState(props, width);

  // The listeners outlive any one layout, so they read the current state
  const handleInit = (instance: EChartsType): void => {
    attachFlameListeners(instance, {
      onBackgroundClick: () => untrack(() => props.onBackgroundClick)?.(),
      onBarClick: (event) => untrack(() => props.onBarClick)?.(event),
      onBarHover: (event) => untrack(() => props.onBarHover)?.(event),
      onBarLeave: () => untrack(() => props.onBarLeave)?.(),
      rectAt: (index) => untrack(state.layout).rects[index],
    });
  };

  return (
    <div
      ref={(element) => {
        frame.element = element;
      }}
      class={["rs-flame-chart", props.class]}
      style={{ height: `${state.layout().height}px`, width: "100%" }}
    >
      {/* A canvas keeps the pixel ratio it was created with: remount on change */}
      <Show when={pixelRatio()} keyed>
        {(_ratio) => (
          <Echart
            option={state.option}
            setOptionOpts={MERGE_UPDATES}
            onInit={handleInit}
          />
        )}
      </Show>
    </div>
  );
}

export { FlameChart };
export type { FlameChartProps } from "./flame-chart-types";
