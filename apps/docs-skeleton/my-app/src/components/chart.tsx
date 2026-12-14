import type * as Charts from "@ryangreenup/echarts";
import type { JSX } from "@solidjs/web";

import { render } from "@solidjs/web";
import { omit, onSettled } from "solid-js";

import { cn } from "../lib/cn";

type ChartName =
  | "AreaChart"
  | "BarChart"
  | "Chart"
  | "ComboChart"
  | "DonutChart"
  | "LineChart"
  | "SparkAreaChart"
  | "SparkBarChart"
  | "SparkLineChart";

type DocsChartProps<N extends ChartName> = Omit<
  Parameters<(typeof Charts)[N]>[0],
  "class" | "height"
> & {
  class?: string;
  /** The height of the chart, in pixels or as a CSS length. */
  height?: number | string;
};

// ECharts is a large download and draws on a canvas, so the server renders a
// sized box and the chart is loaded and drawn into it after hydration.
function docsChart<N extends ChartName>(
  name: N,
  box: { class: string; height: string },
) {
  return function DocsChart(props: DocsChartProps<N>): JSX.Element {
    let host!: HTMLSpanElement;
    const rest = omit(props, "class", "height");

    onSettled(() => {
      let dispose: (() => void) | undefined;
      let cancelled = false;
      void import("@ryangreenup/echarts").then((charts) => {
        if (cancelled || !host.isConnected) return;
        const Chart = charts[name] as (p: typeof rest) => JSX.Element;
        dispose = render(() => <Chart {...rest} />, host);
      });
      return () => {
        cancelled = true;
        dispose?.();
      };
    });

    // A span, so a spark chart can sit in a paragraph
    return (
      <span
        ref={host}
        class={cn("fd-chart not-prose", box.class, props.class)}
        style={{
          height:
            typeof props.height === "number"
              ? `${props.height}px`
              : (props.height ?? box.height),
        }}
      />
    );
  };
}

const block = { class: "my-6 block w-full", height: "20rem" };
const spark = { class: "inline-block w-28 align-middle", height: "2rem" };

export const chartComponents = {
  AreaChart: docsChart("AreaChart", block),
  BarChart: docsChart("BarChart", block),
  Chart: docsChart("Chart", block),
  ComboChart: docsChart("ComboChart", block),
  DonutChart: docsChart("DonutChart", { ...block, height: "16rem" }),
  LineChart: docsChart("LineChart", block),
  SparkAreaChart: docsChart("SparkAreaChart", spark),
  SparkBarChart: docsChart("SparkBarChart", spark),
  SparkLineChart: docsChart("SparkLineChart", spark),
};
