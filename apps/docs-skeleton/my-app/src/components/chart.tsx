import type {
  AreaChart,
  BarChart,
  Chart,
  ComboChart,
  DonutChart,
  LineChart,
  SparkAreaChart,
  SparkBarChart,
  SparkLineChart,
} from "@ryangreenup/echarts";
import type { ComponentProps, JSX } from "@solidjs/web";

import { render } from "@solidjs/web";

import { cn } from "../lib/cn";
import { drawLoaded } from "../lib/draw-loaded";

// ECharts is a large download and draws on a canvas, so the server renders a
// sized box and the chart is loaded and drawn into it after hydration.
interface Charts {
  AreaChart: typeof AreaChart;
  BarChart: typeof BarChart;
  Chart: typeof Chart;
  ComboChart: typeof ComboChart;
  DonutChart: typeof DonutChart;
  LineChart: typeof LineChart;
  SparkAreaChart: typeof SparkAreaChart;
  SparkBarChart: typeof SparkBarChart;
  SparkLineChart: typeof SparkLineChart;
}

type ChartName = keyof Charts;

// Keeps each member of the union of props that `Chart` takes.
type WithoutClass<Props> = Props extends unknown ? Omit<Props, "class"> : never;

interface BoxProps {
  class?: string;
  /** The height of the chart, in pixels or as a CSS length. */
  height?: number | string;
}

type DocsChartProps<N extends ChartName> = WithoutClass<
  ComponentProps<Charts[N]>
> &
  BoxProps;

function docsChart<N extends ChartName>(
  box: { class: string; height: string },
  draw: (charts: Charts, props: DocsChartProps<N>) => JSX.Element,
): (props: DocsChartProps<N>) => JSX.Element {
  return function DocsChart(props) {
    let host!: HTMLSpanElement;

    drawLoaded({
      host: () => host,
      load: () => import("@ryangreenup/echarts"),
      draw: (charts) => render(() => draw(charts, props), host),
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
  AreaChart: docsChart<"AreaChart">(block, (charts, props) => (
    <charts.AreaChart {...props} class={undefined} />
  )),
  BarChart: docsChart<"BarChart">(block, (charts, props) => (
    <charts.BarChart {...props} class={undefined} />
  )),
  Chart: docsChart<"Chart">(block, (charts, props) => (
    <charts.Chart {...props} class={undefined} />
  )),
  ComboChart: docsChart<"ComboChart">(block, (charts, props) => (
    <charts.ComboChart {...props} class={undefined} />
  )),
  DonutChart: docsChart<"DonutChart">(
    { ...block, height: "16rem" },
    (charts, props) => <charts.DonutChart {...props} class={undefined} />,
  ),
  LineChart: docsChart<"LineChart">(block, (charts, props) => (
    <charts.LineChart {...props} class={undefined} />
  )),
  SparkAreaChart: docsChart<"SparkAreaChart">(spark, (charts, props) => (
    <charts.SparkAreaChart {...props} class={undefined} />
  )),
  SparkBarChart: docsChart<"SparkBarChart">(spark, (charts, props) => (
    <charts.SparkBarChart {...props} class={undefined} />
  )),
  SparkLineChart: docsChart<"SparkLineChart">(spark, (charts, props) => (
    <charts.SparkLineChart {...props} class={undefined} />
  )),
};
