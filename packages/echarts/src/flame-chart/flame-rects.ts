import type {
  CollapsedConfig,
  FlameLabel,
  FlameRect,
  GroupStrip,
  LevelItem,
  SymbolLabel,
  TextAlign,
} from "./types";
import type { WalkBar, WalkConfig } from "./walk-tree";

import {
  BAR_BORDER_WIDTH,
  GROUP_STRIP_MARGIN_LEFT,
  GROUP_STRIP_PADDING,
  GROUP_STRIP_WIDTH,
  GROUP_TEXT_OFFSET,
  LABEL_THRESHOLD,
  PIXELS_PER_LEVEL,
} from "./constants";
import { layoutLabel } from "./label-layout";
import { walkTree } from "./walk-tree";

/** A tree, its view and how its bars are colored and labeled. */
interface FlameRectsConfig {
  walk: WalkConfig;
  getColor: (item: Readonly<LevelItem>, label: string) => string;
  mutedColor: string;
  textAlign: TextAlign;
  symbolLabel: SymbolLabel;
}

/** The bars of a tree and the height they need. */
interface FlameRects {
  rects: FlameRect[];
  height: number;
}

const stripFor = (
  group: Readonly<CollapsedConfig>,
  item: LevelItem,
): GroupStrip => {
  if (group.collapsed) {
    return "collapsed";
  }
  if (group.items[0] === item) {
    return "top";
  }
  return group.items.at(-1) === item ? "bottom" : "middle";
};

// The label of a bar, clipped to the visible part of the bar. A group strip
// covers the start of the bar, so the text starts after it
const labelFor = (
  bar: Readonly<WalkBar>,
  config: Readonly<FlameRectsConfig>,
  group: Readonly<CollapsedConfig> | undefined,
): FlameLabel | undefined => {
  const edge = bar.x + BAR_BORDER_WIDTH;
  const stripEnd =
    bar.x + GROUP_STRIP_MARGIN_LEFT + GROUP_STRIP_WIDTH + GROUP_STRIP_PADDING;
  const clipStart = Math.max(edge, 0, group === undefined ? edge : stripEnd);
  const clipEnd = Math.min(edge + bar.width, config.walk.wrapperWidth);
  if (clipEnd <= clipStart) {
    return undefined;
  }
  const isShifted = group !== undefined && config.textAlign !== "right";
  const offset = isShifted ? GROUP_STRIP_MARGIN_LEFT + GROUP_TEXT_OFFSET : 0;
  const count = group?.collapsed === true ? `(${group.items.length}) ` : "";
  return layoutLabel({
    clipEnd,
    clipStart,
    data: config.walk.data,
    item: bar.item,
    label: count + bar.label,
    symbolLabel: config.symbolLabel,
    textAlign: config.textAlign,
    width: bar.width,
    x: bar.x + offset,
  });
};

const toRect = (
  bar: Readonly<WalkBar>,
  config: Readonly<FlameRectsConfig>,
): FlameRect => {
  const isLabeled = !bar.muted && bar.width >= LABEL_THRESHOLD;
  const group = isLabeled ? config.walk.collapsedMap.get(bar.item) : undefined;
  return {
    ...bar,
    fill: bar.muted ? config.mutedColor : config.getColor(bar.item, bar.label),
    strip: group === undefined ? undefined : stripFor(group, bar.item),
    text: isLabeled ? labelFor(bar, config, group) : undefined,
  };
};

/**
 * Lays out the visible bars of a tree, with the fill, group strip and label
 * of each one resolved.
 */
function buildFlameRects(config: Readonly<FlameRectsConfig>): FlameRects {
  const rects: FlameRect[] = [];
  let height = PIXELS_PER_LEVEL;
  walkTree(config.walk, (bar) => {
    rects.push(toRect(bar, config));
    height = Math.max(height, bar.y + bar.height);
  });
  return { height, rects };
}

export { buildFlameRects };
export type { FlameRects, FlameRectsConfig };
