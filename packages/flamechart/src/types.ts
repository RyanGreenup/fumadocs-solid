import type {
  FlameDirection,
  FlameFrame,
  FlameGraphDataContainer,
  LevelItem,
  TextAlign,
} from "@ryangreenup/echarts";
import type { JSX } from "@solidjs/web";

/** Which panes are shown. */
type PaneView = "both" | "flame" | "table";

/** A bar the pointer is on, and the total of the tree it is in. */
interface BarTarget {
  /** The tree the bar is in: callers are drawn toward their parents. */
  direction: FlameDirection;
  item: LevelItem;
  label: string;
  /** Pointer position in the viewport. */
  x: number;
  y: number;
  /** The value that spans the full width of the bar's tree. */
  totalViewTicks: number;
}

/** An extra entry for the context menu of a bar. */
interface ContextMenuButton {
  label: string;
  onClick: () => void;
}

/** Props for `Flamegraph`. */
interface FlamegraphProps {
  /** The profile, as nested-set columns. See `foldedToFrame`. */
  data: FlameFrame;
  class?: string | undefined;
  /** Rendered at the start of the header, before the search. */
  extraHeaderElements?: JSX.Element | undefined;
  /** More entries for the context menu of a bar. */
  getExtraContextMenuButtons?:
    | ((
        target: Readonly<BarTarget>,
        data: FlameGraphDataContainer,
      ) => ContextMenuButton[])
    | undefined;
  /** Show only the flame graph: no header, no table, no context menu. */
  showFlameGraphOnly?: boolean | undefined;
  /** Stack the table above the flame graph at any width. */
  vertical?: boolean | undefined;
  /** Keep the header in view while the page scrolls. */
  stickyHeader?: boolean | undefined;
  /** Never group a parent with its only child. */
  disableCollapsing?: boolean | undefined;
  /** Called with the symbol of a table row that was clicked. */
  onTableSymbolClick?: ((symbol: string) => void) | undefined;
  onViewSelected?: ((view: PaneView) => void) | undefined;
  onTextAlignSelected?: ((align: TextAlign) => void) | undefined;
  /** Called with the column and direction, as in `self_desc`. */
  onTableSort?: ((sort: string) => void) | undefined;
}

export type { BarTarget, ContextMenuButton, FlamegraphProps, PaneView };
