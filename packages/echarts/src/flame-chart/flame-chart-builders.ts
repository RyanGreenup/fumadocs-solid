import type { CustomSeriesRenderItemReturn, EChartsOption } from "echarts";

import type { FlameDirection, FlameRect } from "./types";

import {
  BAR_BORDER_WIDTH,
  BAR_FONT,
  BAR_GROUP_STRIP_COLOR,
  BAR_TEXT_COLOR,
  GROUP_STRIP_MARGIN_LEFT,
  GROUP_STRIP_WIDTH,
  PIXELS_PER_LEVEL,
  UPDATE_ANIMATION_MS,
} from "./constants";

type FlameElement = NonNullable<CustomSeriesRenderItemReturn>;

/** The laid out bars of one tree and what the canvas needs to draw them. */
interface FlameOptionConfig {
  rects: readonly FlameRect[];
  direction: FlameDirection;
  /** Width of the drawing area. Bars are clipped to it. */
  width: number;
  /** Color of the gap around each bar. */
  stroke: string;
}

/** The series id. A stable id lets ECharts animate between layouts. */
const FLAME_SERIES_ID = "flame";

const HALF = 2;
const QUARTER = 4;

// The part of a horizontal span that is inside the drawing area
const clipSpan = (
  x: number,
  width: number,
  limit: number,
): { x: number; width: number } | undefined => {
  const start = Math.max(x, 0);
  const end = Math.min(x + width, limit);
  return end > start ? { width: end - start, x: start } : undefined;
};

// A strip on the left edge marks an item of a collapsible group. Its
// vertical extent shows where the item sits in the group
const stripExtent = (
  rect: Readonly<FlameRect>,
): { y: number; height: number } => {
  const half = rect.height / HALF;
  if (rect.strip === "collapsed") {
    return { height: half, y: rect.y + rect.height / QUARTER };
  }
  if (rect.strip === "top") {
    return { height: half, y: rect.y + half };
  }
  if (rect.strip === "bottom") {
    return { height: half, y: rect.y };
  }
  return { height: rect.height, y: rect.y };
};

const stripElement = (
  rect: Readonly<FlameRect>,
  limit: number,
): FlameElement[] => {
  const span =
    rect.strip === undefined
      ? undefined
      : clipSpan(rect.x + GROUP_STRIP_MARGIN_LEFT, GROUP_STRIP_WIDTH, limit);
  if (span === undefined) {
    return [];
  }
  return [
    {
      shape: { ...span, ...stripExtent(rect) },
      silent: true,
      style: { fill: BAR_GROUP_STRIP_COLOR },
      type: "rect",
    },
  ];
};

const textElement = (rect: Readonly<FlameRect>): FlameElement[] => {
  if (rect.text === undefined) {
    return [];
  }
  return [
    {
      silent: true,
      style: {
        fill: BAR_TEXT_COLOR,
        font: BAR_FONT,
        text: rect.text.text,
        verticalAlign: "middle",
        x: rect.text.x,
        y: rect.y + PIXELS_PER_LEVEL / HALF + 1,
      },
      type: "text",
    },
  ];
};

/**
 * Builds the elements of one bar: the bar, the strip of a collapsible group
 * and the label. Returns undefined for a bar outside the drawing area.
 */
function renderBar(
  rect: Readonly<FlameRect> | undefined,
  config: Readonly<Pick<FlameOptionConfig, "stroke" | "width">>,
): CustomSeriesRenderItemReturn {
  const span =
    rect === undefined
      ? undefined
      : clipSpan(rect.x + BAR_BORDER_WIDTH, rect.width, config.width);
  if (rect === undefined || span === undefined) {
    return undefined;
  }
  const outline = rect.muted ? {} : { lineWidth: 1, stroke: config.stroke };
  const bar: FlameElement = {
    shape: { ...span, height: rect.height, y: rect.y },
    style: { fill: rect.fill, ...outline },
    type: "rect",
  };
  return {
    children: [bar, ...stripElement(rect, config.width), ...textElement(rect)],
    type: "group",
  };
}

/**
 * Builds the ECharts option of a flame chart: one custom series with one
 * item per visible bar. An item is named after the rows it stands for, so a
 * bar keeps its identity across updates and moves to its new place.
 */
function buildFlameOption(config: Readonly<FlameOptionConfig>): EChartsOption {
  return {
    animationDuration: 0,
    animationDurationUpdate: UPDATE_ANIMATION_MS,
    animationEasingUpdate: "cubicOut",
    series: [
      {
        coordinateSystem: "none",
        data: config.rects.map((rect, index) => ({
          name: `${config.direction}:${rect.item.itemIndexes.join(",")}`,
          value: [index],
        })),
        id: FLAME_SERIES_ID,
        renderItem: (params) =>
          renderBar(config.rects[params.dataIndex], config),
        type: "custom",
      },
    ],
    tooltip: { show: false },
  };
}

export { buildFlameOption, FLAME_SERIES_ID, renderBar };
export type { FlameOptionConfig };
