import type { JSX } from "@solidjs/web";

import SandwichIcon from "@lucide/solid/icons/sandwich";
import SearchIcon from "@lucide/solid/icons/search";
import {
  diffScale,
  formatValue,
  getBarColorByPackage,
  rgbCss,
  valueText,
} from "@ryangreenup/echarts";
import { Show } from "solid-js";

import type { FlamegraphState } from "./create-flamegraph-state";
import type { TopTableRow } from "./top-table-rows";

import { anchoredSearch } from "./label-search";
import { formatDiff } from "./top-table-rows";
import { Button } from "./ui/button";

interface CellProps {
  row: TopTableRow;
  state: FlamegraphState;
}

/** What the cells need to know about the page, besides the state. */
interface CellContext {
  state: FlamegraphState;
  /** Whether the page background is light. Package colors are brightened. */
  isLight: () => boolean;
  onSymbolClick: (symbol: string) => void;
}

/**
 * The actions of a row: search for the symbol, and show its sandwich view.
 * Each one turns itself off when it is already in effect.
 *
 * @param props - The row and the flame graph state.
 * @returns The two buttons.
 */
const ActionsCell = (props: CellProps): JSX.Element => {
  const isSearched = (): boolean =>
    props.state.search() === anchoredSearch(props.row.label);
  const isSandwiched = (): boolean =>
    props.state.sandwichItem() === props.row.label;
  const searchLabel = (): string =>
    isSearched() ? "Clear from search" : "Search for symbol";
  const sandwichLabel = (): string =>
    isSandwiched() ? "Remove from sandwich view" : "Show in sandwich view";
  return (
    <span class="flex">
      <Button
        aria-label={searchLabel()}
        aria-pressed={isSearched() ? "true" : "false"}
        class="aria-pressed:bg-fd-primary/15 aria-pressed:text-fd-foreground"
        size="icon-xs"
        title={searchLabel()}
        variant="ghost"
        onClick={() => {
          props.state.setSearch(
            isSearched() ? "" : anchoredSearch(props.row.label),
          );
        }}
      >
        <SearchIcon aria-hidden="true" />
      </Button>
      <Button
        aria-label={sandwichLabel()}
        aria-pressed={isSandwiched() ? "true" : "false"}
        class="aria-pressed:bg-fd-primary/15 aria-pressed:text-fd-foreground"
        size="icon-xs"
        title={sandwichLabel()}
        variant="ghost"
        onClick={() => {
          props.state.setSandwichItem(
            isSandwiched() ? undefined : props.row.label,
          );
          // The sandwich view is drawn in the flame graph pane
          if (props.state.paneView() === "table") {
            props.state.setPaneView("both");
          }
        }}
      >
        <SandwichIcon aria-hidden="true" />
      </Button>
    </span>
  );
};

/**
 * The symbol of a row. A click highlights the symbol in the flame graph,
 * and a second click removes the highlight.
 *
 * @param props - The row and the cell context.
 * @returns The symbol, with its package color when bars are colored so.
 */
const SymbolCell = (props: { row: TopTableRow } & CellContext): JSX.Element => (
  <button
    class="block w-full truncate text-left font-mono text-xs"
    data-slot="flamegraph-symbol"
    title={props.row.label}
    type="button"
    onClick={() => {
      props.onSymbolClick(props.row.label);
    }}
  >
    <Show when={props.state.pane.colorScheme() === "packageBased"}>
      <span
        aria-hidden="true"
        class="me-1.5 inline-block size-2 rounded-xs align-middle"
        style={{
          background: rgbCss(
            getBarColorByPackage(props.row.label, props.isLight()),
          ),
        }}
      />
    </Show>
    {props.row.label}
  </button>
);

/**
 * A value as a percent of the profile. The value itself, the self value
 * and the sample count are in the hover text.
 *
 * @param props - The row, the percent to show and the value it stands for.
 * @returns The percent.
 */
const PercentCell = (
  props: CellProps & { percent: number; value: number },
): JSX.Element => {
  const display = (value: number): string =>
    valueText(props.state.data().display(value));
  const title = (): string =>
    [
      `Value: ${display(props.value)}`,
      `Self: ${display(props.row.self)}`,
      `Samples: ${valueText(formatValue(props.value))}`,
    ].join("\n");
  return (
    <span class="block text-right tabular-nums" title={title()}>
      {props.percent.toFixed(2)}%
    </span>
  );
};

/**
 * The change of a symbol's share, colored on the scale of the color scheme
 * in effect.
 *
 * @param props - The row and the flame graph state.
 * @returns The change, or `new` or `removed`.
 */
const DiffCell = (props: CellProps): JSX.Element => (
  <span
    class="block text-right font-medium tabular-nums"
    style={{
      color: rgbCss(diffScale(props.state.pane.colorScheme(), props.row.diff)),
    }}
  >
    {formatDiff(props.row.diff)}
  </span>
);

export { ActionsCell, DiffCell, PercentCell, SymbolCell };
export type { CellContext };
