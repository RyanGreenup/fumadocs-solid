import type { JSX } from "@solidjs/web";

import { render } from "@solidjs/testing-library";
import { getInstanceByDom } from "echarts/core";
import { expect, vi } from "vitest";
import { userEvent } from "vitest/browser";

import type { ECharts, EchartTooltipParams } from "../src";

interface SeriesSummary {
  /** The values of the series, in data order. */
  data: unknown[];
  name: unknown;
  type: unknown;
}

interface MountedChart {
  /** The live ECharts instance behind the rendered chart. */
  instance: ECharts;
  host: HTMLElement;
  unmount: () => void;
}

type Path = readonly (number | string)[];

const ANIMATION_TIMEOUT = 5000;
const HALF = 2;
const PAIR = 2;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** Walks a path of keys and indexes through untyped data. */
const readPath = (source: unknown, path: Path): unknown => {
  let value = source;
  for (const key of path) {
    value = isRecord(value) ? Reflect.get(value, key) : undefined;
  }
  return value;
};

/** Read a value out of the untyped option that ECharts hands back. */
const readOption = (instance: ECharts, path: Path): unknown =>
  readPath(instance.getOption(), path);

/** Whether an option value is an object, such as a series' `areaStyle`. */
const isOptionObject = (value: unknown): boolean => isRecord(value);

// Calls a method that the ECharts types do not expose
const invoke = (
  target: unknown,
  method: string,
  args: readonly unknown[],
): unknown => {
  const candidate: unknown = isRecord(target)
    ? Reflect.get(target, method)
    : undefined;
  if (typeof candidate !== "function") {
    throw new TypeError(`No method "${method}" to call`);
  }
  const result: unknown = Reflect.apply(candidate, target, [...args]);
  return result;
};

// A bar chart stores `{ value, itemStyle }` items; the other charts store
// bare values
const itemValue = (item: unknown): unknown =>
  isRecord(item) && "value" in item ? item["value"] : item;

const toSummary = (entry: Readonly<Record<string, unknown>>): SeriesSummary => {
  const { data } = entry;
  return {
    data: Array.isArray(data)
      ? data.map((item: unknown) => itemValue(item))
      : [],
    name: entry["name"],
    type: entry["type"],
  };
};

/** The type, name and values of every series the chart currently draws. */
const seriesSummary = (instance: ECharts): SeriesSummary[] => {
  const series = readOption(instance, ["series"]);
  if (!Array.isArray(series)) {
    return [];
  }
  return series.flatMap((entry: unknown) =>
    isRecord(entry) ? [toSummary(entry)] : [],
  );
};

const findChart = (
  container: HTMLElement,
): Pick<MountedChart, "host" | "instance"> => {
  const host = container.querySelector<HTMLElement>(".rs-echart");
  const instance = host === null ? undefined : getInstanceByDom(host);
  if (host === null || instance === undefined) {
    throw new Error("The chart has not created its ECharts instance yet");
  }
  return { host, instance };
};

/**
 * Renders a chart in a 400 by 300 box and resolves once ECharts has created
 * its instance and applied the first option. The entrance animation may
 * still be running; `settled` waits for it.
 */
const mountChart = async (chart: () => JSX.Element): Promise<MountedChart> => {
  const { container, unmount } = render(() => (
    <div style={{ height: "300px", width: "400px" }}>{chart()}</div>
  ));
  const found = await vi.waitFor(() => {
    const mounted = findChart(container);

    expect(seriesSummary(mounted.instance)).not.toHaveLength(0);

    return mounted;
  });
  return { ...found, unmount };
};

/** Waits until the chart has no running animation, so hit testing is stable. */
const settled = async (instance: ECharts): Promise<void> => {
  // A line draws itself in over about a second
  await vi.waitFor(
    () => {
      expect(instance.getZr().animation.isFinished()).toBe(true);
    },
    { timeout: ANIMATION_TIMEOUT },
  );
};

const numberAt = (source: unknown, key: number | string): number => {
  const value = readPath(source, [key]);
  if (typeof value !== "number") {
    throw new TypeError(`The item layout has no numeric "${key}"`);
  }
  return value;
};

// A bar can start outside the plot (a sparkline's axis starts at its
// smallest value), so take the middle of the part that is drawn
const visibleMiddle = (start: number, size: number, limit: number): number => {
  const from = Math.max(Math.min(start, start + size), 0);
  const to = Math.min(Math.max(start, start + size), limit);
  return (from + to) / HALF;
};

/**
 * The pixel at the middle of one drawn data item: the centre of a bar, the
 * point of a line, or the middle of a pie slice. ECharts keeps these layouts
 * on its series data, which has no public accessor.
 */
const itemCenter = (
  instance: ECharts,
  seriesIndex: number,
  dataIndex: number,
): [number, number] => {
  const model = invoke(instance, "getModel", []);
  const series = invoke(model, "getSeriesByIndex", [seriesIndex]);
  const data = invoke(series, "getData", []);
  const layout = invoke(data, "getItemLayout", [dataIndex]);
  if (!isRecord(layout)) {
    // A line keeps one flat [x0, y0, x1, y1, ...] list for the whole series
    const points = invoke(data, "getLayout", ["points"]);
    return [
      numberAt(points, dataIndex * PAIR),
      numberAt(points, dataIndex * PAIR + 1),
    ];
  }
  if ("cx" in layout) {
    const angle =
      (numberAt(layout, "startAngle") + numberAt(layout, "endAngle")) / HALF;
    const radius = (numberAt(layout, "r0") + numberAt(layout, "r")) / HALF;
    return [
      numberAt(layout, "cx") + Math.cos(angle) * radius,
      numberAt(layout, "cy") + Math.sin(angle) * radius,
    ];
  }
  return [
    visibleMiddle(
      numberAt(layout, "x"),
      numberAt(layout, "width"),
      instance.getWidth(),
    ),
    visibleMiddle(
      numberAt(layout, "y"),
      numberAt(layout, "height"),
      instance.getHeight(),
    ),
  ];
};

const nextFrame = async (): Promise<void> => {
  const { promise, resolve } = Promise.withResolvers<number>();
  requestAnimationFrame(resolve);
  await promise;
};

/**
 * Clicks the middle of one drawn data item with a real pointer. The pointer
 * rests on the item first: a line only draws the symbol that takes the click
 * while its point is hovered.
 */
const clickItem = async (
  chart: MountedChart,
  seriesIndex: number,
  dataIndex: number,
): Promise<void> => {
  await settled(chart.instance);
  const [x, y] = itemCenter(chart.instance, seriesIndex, dataIndex);
  await userEvent.hover(chart.host, { position: { x, y } });
  await nextFrame();
  await settled(chart.instance);
  await userEvent.click(chart.host, { position: { x, y } });
};

/**
 * Calls a function found in the chart's current option, the way ECharts
 * would. Returns `undefined` when the option has no function there.
 */
const callOption = (
  instance: ECharts,
  path: Path,
  args: readonly unknown[],
): unknown => {
  const candidate = readOption(instance, path);
  if (typeof candidate !== "function") {
    return undefined;
  }
  const result: unknown = Reflect.apply(candidate, undefined, [...args]);
  return result;
};

/**
 * Calls the chart's tooltip formatter with the given params, the way ECharts
 * does when the pointer rests on a data point.
 */
const callTooltipFormatter = (instance: ECharts, params: unknown): unknown =>
  callOption(instance, ["tooltip", 0, "formatter"], [params, ""]);

/** Formats a value with the tooltip's `valueFormatter`, as ECharts would. */
const callTooltipValueFormatter = (
  instance: ECharts,
  value: unknown,
): unknown =>
  callOption(instance, ["tooltip", 0, "valueFormatter"], [value, 0]);

/** The data points a tooltip formatter was given, as a list. */
const tooltipItems = (
  params: EchartTooltipParams | undefined,
): { name: string; seriesName?: string }[] => {
  if (params === undefined) {
    return [];
  }
  return Array.isArray(params) ? params : [params];
};

/** A tooltip formatter that names each point as `series@category`. */
const describeTooltip = (params: EchartTooltipParams): string =>
  tooltipItems(params)
    .map((item) => `${item.seriesName}@${item.name}`)
    .join(",");

export {
  callOption,
  callTooltipFormatter,
  callTooltipValueFormatter,
  clickItem,
  describeTooltip,
  isOptionObject,
  itemCenter,
  mountChart,
  readOption,
  readPath,
  seriesSummary,
  settled,
  tooltipItems,
};
export type { MountedChart, SeriesSummary };
