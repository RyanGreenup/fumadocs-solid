import type {
  FlameLabel,
  FrameReader,
  LevelItem,
  SymbolLabel,
  TextAlign,
} from "./types";

import { BAR_FONT, BAR_TEXT_PADDING_LEFT } from "./constants";
import { valueText } from "./format-value";
import { functionName } from "./walk-tree";

/** A bar's label and the region of the bar it may be drawn in. */
interface LabelLayoutConfig {
  data: FrameReader;
  /** The label, with the count of a collapsed group in front. */
  label: string;
  item: LevelItem;
  /** Width of the bar. */
  width: number;
  /** Where the text starts when it is left aligned. */
  x: number;
  textAlign: TextAlign;
  symbolLabel: SymbolLabel;
  /** Left and right edge of the region the text is clipped to. */
  clipStart: number;
  clipEnd: number;
}

// Width used when no canvas is available to measure with
const FALLBACK_CHAR_WIDTH = 7.2;

// Cached 2d context; `null` records that the browser could not provide one
const cache: { context?: CanvasRenderingContext2D | null } = {};

const measureContext = (): CanvasRenderingContext2D | null => {
  if (cache.context === undefined) {
    cache.context = document.createElement("canvas").getContext("2d");
    if (cache.context !== null) {
      cache.context.font = BAR_FONT;
    }
  }
  return cache.context;
};

/** The width of a string in the bar label font, in pixels. */
function textWidth(text: string): number {
  return (
    measureContext()?.measureText(text).width ??
    text.length * FALLBACK_CHAR_WIDTH
  );
}

/**
 * Finds the part of a bar's label that is visible, and where it starts.
 *
 * The label is the symbol and its value. Alignment only matters when the
 * symbol does not fit: right alignment then drops the value and keeps the
 * end of the symbol in view. The text is clipped by whole characters, which
 * the monospace font allows, so it can be drawn as one plain text element.
 */
function layoutLabel(
  config: Readonly<LabelLayoutConfig>,
): FlameLabel | undefined {
  const symbol =
    config.symbolLabel === "name" ? functionName(config.label) : config.label;
  const value = valueText(config.data.display(config.item.value));
  const room = config.width - BAR_TEXT_PADDING_LEFT;
  const isRightAligned =
    config.textAlign === "right" && textWidth(symbol) > room;
  const text = isRightAligned ? symbol : `${symbol} (${value})`;
  const start = isRightAligned
    ? config.x + config.width - BAR_TEXT_PADDING_LEFT - textWidth(text)
    : Math.max(config.x, 0) + BAR_TEXT_PADDING_LEFT;

  const charWidth = textWidth("M");
  const first = Math.max(0, Math.ceil((config.clipStart - start) / charWidth));
  const last = Math.min(
    text.length,
    Math.floor((config.clipEnd - start) / charWidth),
  );
  if (last <= first) {
    return undefined;
  }
  return { text: text.slice(first, last), x: start + first * charWidth };
}

export { layoutLabel, textWidth };
export type { LabelLayoutConfig };
