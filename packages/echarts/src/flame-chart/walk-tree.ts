import type { CollapsedMap } from "./collapsed-map";
import type { FlameDirection, FrameReader, LevelItem } from "./types";

import {
  BAR_BORDER_WIDTH,
  HIDE_THRESHOLD,
  MUTE_THRESHOLD,
  PIXELS_PER_LEVEL,
} from "./constants";

/** The tree to lay out and the view it is laid out in. */
interface WalkConfig {
  root: LevelItem;
  direction: FlameDirection;
  data: FrameReader;
  /** The value that spans the full width when nothing is zoomed. */
  totalViewTicks: number;
  /** Left and right edge of the zoomed range, as shares of the total. */
  rangeMin: number;
  rangeMax: number;
  /** Width of the drawing area in pixels. */
  wrapperWidth: number;
  collapsedMap: CollapsedMap;
}

/** The geometry of one visible bar. */
interface WalkBar {
  item: LevelItem;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  muted: boolean;
}

interface StackEntry {
  item: LevelItem;
  /** Rows to shift by, from collapsed groups above this item. */
  levelOffset: number;
}

interface Span {
  x: number;
  width: number;
  muted: boolean;
}

interface CollapseState {
  /** The item that drew the collapsed group being walked. */
  rendered: LevelItem | undefined;
}

interface CollapseStep {
  /** The item belongs to a collapsed group that is already drawn. */
  isHidden: boolean;
  /** How the rows below shift because this item is not drawn. */
  offsetChange: number;
}

const DRAWN: CollapseStep = { isHidden: false, offsetChange: 0 };

const COLLAPSED_PREFIX = /^\(\d+\) /u;
const IMPORT_PATH = /^(?:[\w.-]+\/)+/u;

/**
 * Drops the import path of a label. The count in front of a collapsed
 * group's label stays.
 */
function functionName(label: string): string {
  const prefix = COLLAPSED_PREFIX.exec(label)?.[0] ?? "";
  return prefix + label.slice(prefix.length).replace(IMPORT_PATH, "");
}

const pixelsPerTick = (config: Readonly<WalkConfig>): number =>
  config.wrapperWidth /
  config.totalViewTicks /
  (config.rangeMax - config.rangeMin);

// The horizontal extent of an item, or undefined when it cannot be seen:
// too narrow to draw, or outside the zoomed range. Its descendants are then
// out of sight too
const visibleSpan = (
  item: Readonly<LevelItem>,
  config: Readonly<WalkConfig>,
  scale: number,
): Span | undefined => {
  const muted = item.value * scale <= MUTE_THRESHOLD;
  const border = muted ? 0 : BAR_BORDER_WIDTH;
  const width = item.value * scale - border - border;
  const x = (item.start - config.totalViewTicks * config.rangeMin) * scale;
  const isOffscreen = x > config.wrapperWidth || x + width < 0;
  if (width < HIDE_THRESHOLD || isOffscreen) {
    return undefined;
  }
  return { muted, width, x };
};

// A collapsed group draws as one row: its first item is drawn, the others
// are skipped and pull the rows after them back by one
const collapseStep = (
  item: LevelItem,
  config: Readonly<WalkConfig>,
  state: CollapseState,
): CollapseStep => {
  const group = config.collapsedMap.get(item);
  if (group?.collapsed !== true) {
    state.rendered = undefined;
    return DRAWN;
  }
  if (state.rendered === group.items[0]) {
    const offsetChange = config.direction === "children" ? -1 : 1;
    return { isHidden: true, offsetChange };
  }
  state.rendered = item;
  return DRAWN;
};

/**
 * Walks a tree depth first and reports the geometry of each visible bar.
 * Bars that are too narrow or outside the zoomed range are skipped together
 * with their descendants.
 */
function walkTree(
  config: Readonly<WalkConfig>,
  visit: (bar: WalkBar) => void,
): void {
  const scale = pixelsPerTick(config);
  if (!Number.isFinite(scale) || scale <= 0) {
    // No width yet, or an empty profile
    return;
  }
  const state: CollapseState = { rendered: undefined };
  const stack: StackEntry[] = [{ item: config.root, levelOffset: 0 }];
  for (let entry = stack.pop(); entry; entry = stack.pop()) {
    const { item, levelOffset } = entry;
    const span = visibleSpan(item, config, scale);
    if (span !== undefined) {
      const step = collapseStep(item, config, state);
      if (!step.isHidden) {
        visit({
          ...span,
          height: PIXELS_PER_LEVEL,
          item,
          label: config.data.getLabel(item.itemIndexes[0] ?? 0),
          y: (item.level + levelOffset) * PIXELS_PER_LEVEL,
        });
      }
      const following = item[config.direction] ?? [];
      const offset = levelOffset + step.offsetChange;
      for (const child of following.toReversed()) {
        stack.push({ item: child, levelOffset: offset });
      }
    }
  }
}

export { functionName, walkTree };
export type { WalkBar, WalkConfig };
