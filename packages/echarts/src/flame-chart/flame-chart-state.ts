import type { EChartsOption } from "echarts";
import type { Accessor } from "solid-js";

import { createMemo } from "solid-js";

import type { FlameChartProps } from "./flame-chart-types";
import type { FlameRects } from "./flame-rects";

import { makeColorFunction } from "./bar-colors";
import { CollapsedMap } from "./collapsed-map";
import { buildFlameOption } from "./flame-chart-builders";
import { buildFlameRects } from "./flame-rects";
import { createFlameTheme } from "./flame-theme";

/** The reactive layout of a flame chart and the option drawn from it. */
interface FlameChartState {
  layout: Accessor<FlameRects>;
  option: Accessor<EChartsOption>;
}

const NO_GROUPS = new CollapsedMap();

/**
 * Lays out the bars from the chart's props, the width of its element and
 * the page theme, and builds the ECharts option from the layout.
 */
function createFlameChartState(
  props: Readonly<FlameChartProps>,
  width: Accessor<number>,
): FlameChartState {
  const theme = createFlameTheme();
  const direction = createMemo(() => props.direction ?? "children");
  const layout = createMemo((): FlameRects => {
    const rangeMin = props.rangeMin ?? 0;
    const rangeMax = props.rangeMax ?? 1;
    const fallbackScheme = props.data.isDiffFlamegraph()
      ? "default"
      : "packageBased";
    return buildFlameRects({
      getColor: makeColorFunction({
        colorScheme: props.colorScheme ?? fallbackScheme,
        isLight: theme().isLight,
        matchedLabels: props.matchedLabels,
        mutedColor: theme().muted,
        rangeMax,
        rangeMin,
        topLevel: props.focusedLevel ?? 0,
        totalTicks: props.totalColorTicks ?? props.totalViewTicks,
        totalTicksRight: props.totalTicksRight,
      }),
      mutedColor: theme().muted,
      symbolLabel: props.symbolLabel ?? "full",
      textAlign: props.textAlign ?? "left",
      walk: {
        collapsedMap: props.collapsedMap ?? NO_GROUPS,
        data: props.data,
        direction: direction(),
        rangeMax,
        rangeMin,
        root: props.root,
        totalViewTicks: props.totalViewTicks,
        wrapperWidth: width(),
      },
    });
  });
  const option = createMemo((): EChartsOption =>
    buildFlameOption({
      direction: direction(),
      rects: layout().rects,
      stroke: theme().stroke,
      width: width(),
    }),
  );
  return { layout, option };
}

export { createFlameChartState };
export type { FlameChartState };
