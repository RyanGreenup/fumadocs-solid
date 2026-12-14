/** The unit of a profile's values. */
type FlameUnit = "bytes" | "ns" | "short";

/**
 * A profile as a nested set in plain columns, with the rows in depth-first
 * order. `valueRight` and `selfRight` hold the comparison side of a diff
 * profile; both are present or both are absent.
 */
interface FlameFrame {
  label: string[];
  level: number[];
  /** Total value of the row and its descendants. */
  value: number[];
  /** Value of the row alone. */
  self: number[];
  valueRight?: number[] | undefined;
  selfRight?: number[] | undefined;
  unit?: FlameUnit | undefined;
}

/** One bar of the flame graph, linked to its callers and callees. */
interface LevelItem {
  /** Rows of the frame this item stands for. Merged items have several. */
  itemIndexes: number[];
  value: number;
  /** Comparison value. Undefined unless the profile is a diff. */
  valueRight: number | undefined;
  /** Offset from the left edge of the graph, in the unit of `value`. */
  start: number;
  parents: LevelItem[] | undefined;
  children: LevelItem[];
  level: number;
}

/** A group of items that can render as one row. */
interface CollapsedConfig {
  items: LevelItem[];
  collapsed: boolean;
}

/** How the bars are colored. The last two apply to diff profiles. */
type ColorScheme = "default" | "diffColorBlind" | "packageBased" | "valueBased";

/** Which end of a label stays visible when it does not fit its bar. */
type TextAlign = "left" | "right";

/** Whether a label shows the import path or only the function name. */
type SymbolLabel = "full" | "name";

/** Whether a tree is walked toward the callees or toward the callers. */
type FlameDirection = "children" | "parents";

/** Where an item sits in its collapsible group. */
type GroupStrip = "bottom" | "collapsed" | "middle" | "top";

/** The visible part of a label and where it starts. */
interface FlameLabel {
  text: string;
  x: number;
}

/** A bar with its geometry and colors resolved, ready to draw. */
interface FlameRect {
  item: LevelItem;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  muted: boolean;
  fill: string;
  strip: GroupStrip | undefined;
  text: FlameLabel | undefined;
}

/** A pointer event on a bar. */
interface FlameBarEvent {
  item: LevelItem;
  label: string;
  /** Pointer position in the viewport. */
  clientX: number;
  clientY: number;
}

/** A formatted value: the number, its unit suffix and the raw value. */
interface DisplayValue {
  text: string;
  suffix: string;
  numeric: number;
}

/** What the tree and layout code needs to read from a profile. */
interface FrameReader {
  length: number;
  isDiffFlamegraph: () => boolean;
  getLabel: (index: number) => string;
  getLevel: (index: number) => number;
  getValue: (index: number | readonly number[]) => number;
  getValueRight: (index: number | readonly number[]) => number;
  display: (value: number) => DisplayValue;
}

export type {
  CollapsedConfig,
  ColorScheme,
  DisplayValue,
  FlameBarEvent,
  FlameDirection,
  FlameFrame,
  FlameLabel,
  FlameRect,
  FlameUnit,
  FrameReader,
  GroupStrip,
  LevelItem,
  SymbolLabel,
  TextAlign,
};
