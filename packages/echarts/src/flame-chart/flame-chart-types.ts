import type { CollapsedMap } from "./collapsed-map";
import type { FlameGraphDataContainer } from "./data-container";
import type {
  ColorScheme,
  FlameBarEvent,
  FlameDirection,
  LevelItem,
  SymbolLabel,
  TextAlign,
} from "./types";

/** Props for `FlameChart`. */
interface FlameChartProps {
  /** The profile the tree belongs to. */
  data: FlameGraphDataContainer;
  /** The item the tree is drawn from. */
  root: LevelItem;
  /** Draw the callees below the root (default) or the callers above it. */
  direction?: FlameDirection | undefined;
  /** The value that spans the full width when nothing is zoomed. */
  totalViewTicks: number;
  /**
   * The total that colors are scaled by. Defaults to `totalViewTicks`. A
   * diff passes the whole profile's total, so colors hold in every view.
   */
  totalColorTicks?: number | undefined;
  /** Comparison total of the whole profile. Only a diff has one. */
  totalTicksRight?: number | undefined;
  /** Left edge of the zoomed range, 0 to 1. Defaults to 0. */
  rangeMin?: number | undefined;
  /** Right edge of the zoomed range, 0 to 1. Defaults to 1. */
  rangeMax?: number | undefined;
  /** Collapsible groups. Defaults to none. */
  collapsedMap?: CollapsedMap | undefined;
  /** Defaults to `default` for a diff and `packageBased` otherwise. */
  colorScheme?: ColorScheme | undefined;
  /** Which end of a label stays in view. Defaults to `left`. */
  textAlign?: TextAlign | undefined;
  /** Show the import path (`full`, the default) or only the name. */
  symbolLabel?: SymbolLabel | undefined;
  /** Labels that match a search. Bars with other labels are muted. */
  matchedLabels?: ReadonlySet<string> | undefined;
  /** Level of the focused bar. Bars above it are drawn lighter. */
  focusedLevel?: number | undefined;
  onBarClick?: ((event: FlameBarEvent) => void) | undefined;
  /** Called as the pointer moves over a bar. */
  onBarHover?: ((event: FlameBarEvent) => void) | undefined;
  /** Called when the pointer leaves a bar or the chart. */
  onBarLeave?: (() => void) | undefined;
  /** Called on a click that hit no bar. */
  onBackgroundClick?: (() => void) | undefined;
  class?: string | undefined;
}

export type { FlameChartProps };
