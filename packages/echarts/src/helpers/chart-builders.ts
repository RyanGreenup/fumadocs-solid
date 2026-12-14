import type { LinearGradientObject } from "echarts";

import { graphic } from "echarts/core";

import {
  AXIS_NAME_GAP_OFFSET,
  DATA_ZERO,
  DIM_OPACITY,
  FULL_OPACITY,
  GRID_MARGIN,
  LEGEND_HEIGHT,
  MIN_INTERVAL_INTEGERS,
} from "./constants";

type CurveType =
  | "linear"
  | "smooth"
  | "step"
  | "step-start"
  | "step-end"
  | undefined;

/** Left, center or right placement for a legend. */
type LegendAlign = { left: number } | { left: "center" } | { right: number };

const HEX_LENGTH = 6;
const HEX_RADIX = 16;
const HEX_RED_START = 0;
const HEX_RED_END = 2;
const HEX_GREEN_START = 2;
const HEX_GREEN_END = 4;
const HEX_BLUE_START = 4;

const GRADIENT_ALPHA_DEFAULT = 0.3;
const GRADIENT_ALPHA_END = 0;
const GRADIENT_X0 = 0;
const GRADIENT_Y0 = 0;
const GRADIENT_X1 = 0;
const GRADIENT_Y1 = 1;
const GRADIENT_OFFSET_START = 0;
const GRADIENT_OFFSET_END = 1;

const SOLID_OPACITY = 0.3;

/** Converts a string, number or boolean to text; anything else becomes the empty string. */
function safeToString(value: unknown): string {
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }
  return "";
}

/** Horizontal legend placement: pinned left, centered, or pinned right. */
function buildLegendAlign(legendPosition: string): LegendAlign {
  if (legendPosition === "left") {
    return { left: DATA_ZERO };
  }
  if (legendPosition === "center") {
    return { left: "center" };
  }
  return { right: DATA_ZERO };
}

/** Left grid offset: the y-axis width when the axis is shown, otherwise the plain margin. */
function buildGridLeft(showYAxis: boolean, yAxisWidth: number): number {
  if (showYAxis) {
    return yAxisWidth;
  }
  return GRID_MARGIN;
}

/** Bottom grid offset: room for the legend and, when set, the x-axis label. */
function buildGridBottom(showLegend: boolean, xAxisLabel?: string): number {
  let legendPart = GRID_MARGIN;
  if (showLegend) {
    legendPart = LEGEND_HEIGHT;
  }
  let labelPart = DATA_ZERO;
  if (xAxisLabel !== undefined) {
    labelPart = AXIS_NAME_GAP_OFFSET;
  }
  return legendPart + labelPart;
}

/** Minimum for a value axis: an explicit number, ECharts' 'dataMin', or unset. */
type ValueAxisMin = number | "dataMin" | undefined;

/** Resolves the value axis minimum: an explicit number, "dataMin" for auto, or unset. */
function buildValueAxisMin(
  minValue: number | undefined,
  autoMinValue: boolean,
): ValueAxisMin {
  if (minValue !== undefined) {
    return minValue;
  }
  if (autoMinValue) {
    return "dataMin";
  }
  return undefined;
}

/** Min interval of 1 when decimals are disallowed, otherwise unset. */
function buildMinInterval(allowDecimals: boolean): number | undefined {
  if (allowDecimals) {
    return undefined;
  }
  return MIN_INTERVAL_INTEGERS;
}

/** Maps a curve type to ECharts' `series.step` option. */
function getStepConfig(
  curveType: CurveType,
): false | "start" | "middle" | "end" {
  switch (curveType) {
    case "linear":
    case "smooth":
    case undefined: {
      return false;
    }
    case "step": {
      return "middle";
    }
    case "step-start": {
      return "start";
    }
    case "step-end": {
      return "end";
    }
    default: {
      return false;
    }
  }
}

/** Converts a six-digit hex color to an rgba() string; falls back to blue for other lengths. */
function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.replace("#", "");
  if (normalized.length !== HEX_LENGTH) {
    return `rgba(59, 130, 246, ${alpha})`;
  }
  const red = Number.parseInt(
    normalized.slice(HEX_RED_START, HEX_RED_END),
    HEX_RADIX,
  );
  const green = Number.parseInt(
    normalized.slice(HEX_GREEN_START, HEX_GREEN_END),
    HEX_RADIX,
  );
  const blue = Number.parseInt(
    normalized.slice(HEX_BLUE_START, HEX_LENGTH),
    HEX_RADIX,
  );
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

/** Builds the area style: a vertical gradient fading from `gradientAlpha`, a solid translucent fill, or none. */
function buildAreaStyle(
  fill: "gradient" | "solid" | "none" | undefined,
  color: string,
  gradientAlpha?: number,
): { opacity: number } | { color: LinearGradientObject } | undefined {
  if (fill === "none" || fill === undefined) {
    return undefined;
  }
  if (fill === "solid") {
    return {
      opacity: SOLID_OPACITY,
    };
  }
  const alphaStart = gradientAlpha ?? GRADIENT_ALPHA_DEFAULT;
  return {
    color: new graphic.LinearGradient(
      GRADIENT_X0,
      GRADIENT_Y0,
      GRADIENT_X1,
      GRADIENT_Y1,
      [
        {
          color: hexToRgba(color, alphaStart),
          offset: GRADIENT_OFFSET_START,
        },
        {
          color: hexToRgba(color, GRADIENT_ALPHA_END),
          offset: GRADIENT_OFFSET_END,
        },
      ],
    ),
  };
}

interface ItemOpacityParams {
  category: string;
  dataIndex: number;
  legendSelection: string | undefined;
  pointSelection:
    | {
        seriesName: string;
        dataIndex: number;
      }
    | undefined;
}

// Whether a specific point is selected in the current interaction.
function isPointSelected(params: ItemOpacityParams): boolean {
  const sel = params.pointSelection;
  return (
    sel !== undefined &&
    sel.seriesName === params.category &&
    sel.dataIndex === params.dataIndex
  );
}

// Resolve opacity based on selection state (shared across bar, combo charts)
function isHighlighted(params: ItemOpacityParams): boolean {
  if (params.pointSelection !== undefined) {
    return isPointSelected(params);
  }
  return (
    params.legendSelection === params.category ||
    params.legendSelection === undefined
  );
}

/** Full opacity for the selected category or point, dimmed opacity for the rest. */
function resolveItemOpacity(params: ItemOpacityParams): number {
  if (isHighlighted(params)) {
    return FULL_OPACITY;
  }
  return DIM_OPACITY;
}

export {
  buildAreaStyle,
  buildGridBottom,
  buildGridLeft,
  buildLegendAlign,
  buildMinInterval,
  buildValueAxisMin,
  getStepConfig,
  hexToRgba,
  resolveItemOpacity,
  safeToString,
};
export type { LegendAlign, ValueAxisMin };
