import type { TooltipComponentFormatterCallbackParams } from "echarts";

/**
 * What ECharts passes to a tooltip formatter: one data point for an item
 * tooltip, or one per series for an axis tooltip.
 */
type EchartTooltipParams = TooltipComponentFormatterCallbackParams;

/** A native ECharts tooltip formatter: returns markup or DOM nodes. */
type EchartTooltipFormatter = (
  params: EchartTooltipParams,
) => string | HTMLElement | HTMLElement[];

/** A click on one data point of a series. */
interface EchartSeriesClickEvent {
  /** The series the point belongs to; empty when the series has no name. */
  seriesName: string;
  /** Position of the point in the series data. */
  dataIndex: number;
  /** The raw data item ECharts holds for the point. */
  data: unknown;
  /** The category (axis label or slice name) of the point. */
  name: string;
  /** The value ECharts resolved for the point. */
  value: unknown;
  /** The ECharts series type, such as `bar`, `line` or `pie`. */
  seriesType: string | undefined;
}

/** The axis pointer (tooltip crosshair) moved to another data point. */
interface EchartAxisPointerEvent {
  /** Index of the hovered data point on the primary axis. */
  dataIndex: number;
  /** Raw axis value: the category index or the numeric value. */
  axisValue: number | string;
}

/** Narrows an unknown value to an object whose keys can be read. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Reads a string `name` off an untyped ECharts event payload. */
function readName(value: unknown): string | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const { name } = value;
  return typeof name === "string" ? name : undefined;
}

export { isRecord, readName };
export type {
  EchartAxisPointerEvent,
  EchartSeriesClickEvent,
  EchartTooltipFormatter,
  EchartTooltipParams,
};
