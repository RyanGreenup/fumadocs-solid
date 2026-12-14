import type {
  CollapsedMap,
  ColorScheme,
  FlameDirection,
  FlameGraphDataContainer,
  LevelItem,
  SymbolLabel,
  TextAlign,
} from "@ryangreenup/echarts";
import type { Accessor } from "solid-js";

import { createMemo, createSignal } from "solid-js";

import type { BarTarget } from "./types";

/** The bar the view is zoomed to. */
interface FocusedItem {
  item: LevelItem;
  label: string;
}

/** How one tree of a pane is zoomed. */
interface TreeZoom {
  /** Level of the focused bar. Undefined when the tree has none. */
  focusedLevel: number | undefined;
  min: number;
  max: number;
}

/** The trees a pane draws and the totals its bars are sized by. */
interface PaneTrees {
  /** Root of the callees tree, or of the whole profile. */
  root: LevelItem | undefined;
  /** The sandwiched symbol, whose callers are drawn above it. */
  callersRoot: LevelItem | undefined;
  totalProfileTicks: number;
  /** Comparison total of the profile. Only a diff has one. */
  totalProfileTicksRight: number | undefined;
  /** The value that spans the full width of the pane. */
  totalViewTicks: number;
}

/** What a pane needs from the state shared by every pane. */
interface PaneInputs {
  data: Accessor<FlameGraphDataContainer>;
  sandwichItem: Accessor<string | undefined>;
  isCollapsingDisabled: Accessor<boolean>;
}

/**
 * The state of one flame graph pane. Each pane zooms, colors and collapses
 * on its own, so two panes can show the same profile differently.
 */
interface PaneState {
  trees: Accessor<PaneTrees>;
  focused: Accessor<FocusedItem | undefined>;
  /**
   * The zoom of the tree drawn in a direction. Only the tree of the focused
   * bar zooms: in the sandwich view the other one shows its full range.
   */
  zoom: (direction: FlameDirection) => TreeZoom;
  textAlign: Accessor<TextAlign>;
  symbolLabel: Accessor<SymbolLabel>;
  colorScheme: Accessor<ColorScheme>;
  isCollapsing: Accessor<boolean>;
  collapsedMap: Accessor<CollapsedMap>;
  /** Zooms to a bar. */
  focus: (target: Readonly<BarTarget>) => void;
  resetFocus: () => void;
  setTextAlign: (align: TextAlign) => void;
  setSymbolLabel: (label: SymbolLabel) => void;
  setColorScheme: (scheme: ColorScheme) => void;
  setCollapsing: (isCollapsing: boolean) => void;
  setCollapsedMap: (map: CollapsedMap) => void;
}

const FULL_RANGE = { focused: undefined, max: 1, min: 0 } as const;

interface Zoom {
  focused: FocusedItem | undefined;
  direction?: FlameDirection;
  min: number;
  max: number;
}

const FULL_TREE: TreeZoom = { focusedLevel: undefined, max: 1, min: 0 };

const buildTrees = (
  data: FlameGraphDataContainer,
  sandwichItem: string | undefined,
): PaneTrees => {
  const root = data.getRoot();
  const profile: PaneTrees = {
    callersRoot: undefined,
    root,
    totalProfileTicks: root?.value ?? 0,
    totalProfileTicksRight: root?.valueRight,
    totalViewTicks: root?.value ?? 0,
  };
  if (sandwichItem === undefined) {
    return profile;
  }
  // In the sandwich view the callees tree sizes the bars of both trees
  const { callees, callers } = data.getSandwichLevels(sandwichItem);
  const calleesRoot = callees[0]?.[0];
  return {
    ...profile,
    callersRoot: callers.at(-1)?.[0],
    root: calleesRoot,
    totalViewTicks: calleesRoot?.value ?? 0,
  };
};

/**
 * Creates the state of one pane. The zoom is dropped when the profile or
 * the sandwiched symbol changes, since its bar is then gone. The color
 * scheme and the groups start over with a new profile.
 */
function createPaneState(inputs: Readonly<PaneInputs>): PaneState {
  const trees = createMemo(() =>
    buildTrees(inputs.data(), inputs.sandwichItem()),
  );
  const [zoom, setZoom] = createSignal<Zoom>(() => {
    trees();
    return FULL_RANGE;
  });
  const [textAlign, setTextAlign] = createSignal<TextAlign>("left");
  const [symbolLabel, setSymbolLabel] = createSignal<SymbolLabel>("full");
  const [colorScheme, setColorScheme] = createSignal<ColorScheme>(() =>
    inputs.data().isDiffFlamegraph() ? "default" : "packageBased",
  );
  const [isCollapsing, setCollapsing] = createSignal(true);
  const [collapsedMap, setCollapsedMap] = createSignal<CollapsedMap>(() =>
    inputs
      .data()
      .buildCollapsedMap(isCollapsing() && !inputs.isCollapsingDisabled()),
  );

  return {
    collapsedMap,
    colorScheme,
    focus: (target) => {
      const { direction, item, label, totalViewTicks } = target;
      setZoom({
        direction,
        focused: { item, label },
        max: (item.start + item.value) / totalViewTicks,
        min: item.start / totalViewTicks,
      });
    },
    focused: () => zoom().focused,
    isCollapsing,
    resetFocus: () => {
      setZoom(FULL_RANGE);
    },
    setCollapsedMap: (map) => {
      setCollapsedMap(() => map);
    },
    setCollapsing: (value) => {
      setCollapsing(value);
    },
    setColorScheme: (scheme) => {
      setColorScheme(scheme);
    },
    setSymbolLabel: (label) => {
      setSymbolLabel(label);
    },
    setTextAlign: (align) => {
      setTextAlign(align);
    },
    symbolLabel,
    textAlign,
    trees,
    zoom: (direction) => {
      const current = zoom();
      return current.focused === undefined || current.direction !== direction
        ? FULL_TREE
        : {
            focusedLevel: current.focused.item.level,
            max: current.max,
            min: current.min,
          };
    },
  };
}

export { createPaneState };
export type { FocusedItem, PaneState, PaneTrees, TreeZoom };
