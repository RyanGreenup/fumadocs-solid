import type { FlameGraphDataContainer, LevelItem } from "@ryangreenup/echarts";
import type { JSX } from "@solidjs/web";

import {
  formatValue,
  getProfilePercentage,
  valueText,
} from "@ryangreenup/echarts";
import { Portal } from "@solidjs/web";
import { For, Show } from "solid-js";

import type { FlamegraphState } from "./create-flamegraph-state";
import type { BarTarget } from "./types";

import { diffOf, formatDiff } from "./top-table-rows";

// Distance between the pointer and the tooltip
const POINTER_GAP = 15;
const HALF = 2;

const CELL = "px-1.5 py-0.5 text-right tabular-nums";

const count = (value: number): string => valueText(formatValue(value));

const ratio = (value: number, total: number): number =>
  total > 0 ? value / total : 0;

/**
 * The rows of a diff tooltip: share, value and samples of a bar on each
 * side. The shares are of the whole profile, also in the sandwich view,
 * where a bar's own tree is only part of each side.
 */
const diffRows = (
  data: FlameGraphDataContainer,
  item: Readonly<LevelItem>,
): string[][] => {
  const totalRight = data.getRoot()?.valueRight ?? 0;
  const totalLeft = (data.getRoot()?.value ?? 0) - totalRight;
  const right = item.valueRight ?? 0;
  const left = item.value - right;
  const percentLeft = getProfilePercentage(left, totalLeft);
  const percentRight = getProfilePercentage(right, totalRight);
  // From the exact shares: a small one rounds to 0 but is not new
  const diff = diffOf(ratio(left, totalLeft), ratio(right, totalRight));
  const display = (value: number): string => valueText(data.display(value));
  return [
    ["% of total", `${percentLeft}%`, `${percentRight}%`, formatDiff(diff)],
    ["Value", display(left), display(right), display(right - left)],
    ["Samples", count(left), count(right), count(right - left)],
  ];
};

/**
 * The diff of a bar as a small table.
 *
 * @param props - The profile and the bar.
 * @returns The table.
 */
const DiffTable = (props: {
  data: FlameGraphDataContainer;
  item: LevelItem;
}): JSX.Element => (
  <table>
    <thead>
      <tr class="text-fd-muted-foreground">
        <th class="sr-only">Measure</th>
        <th class={CELL}>Baseline</th>
        <th class={CELL}>Comparison</th>
        <th class={CELL}>Diff</th>
      </tr>
    </thead>
    <tbody>
      <For each={diffRows(props.data, props.item)}>
        {(row) => (
          <tr>
            <For each={row}>
              {(cell, index) => (
                <td class={index() === 0 ? "pe-1.5" : CELL}>{cell}</td>
              )}
            </For>
          </tr>
        )}
      </For>
    </tbody>
  </table>
);

/**
 * The value of a bar: its total and self value as shares of the view. A
 * caller in the sandwich view has no self value: its bar is sized by what it
 * passed down to the symbol, which can be less than its own self value.
 *
 * @param props - The profile and the bar.
 * @returns The lines.
 */
const ValueLines = (props: {
  data: FlameGraphDataContainer;
  target: BarTarget;
}): JSX.Element => {
  const self = (): number => props.data.getSelf(props.target.item.itemIndexes);
  const line = (value: number): string => {
    const share = getProfilePercentage(value, props.target.totalViewTicks);
    return `${valueText(props.data.display(value))} (${share}%)`;
  };
  return (
    <p>
      {props.data.getUnitTitle()}
      <br />
      Total: <b>{line(props.target.item.value)}</b>
      <br />
      <Show when={props.target.direction === "children"}>
        Self: <b>{line(self())}</b>
        <br />
      </Show>
      Samples: <b>{props.target.item.value.toLocaleString("en")}</b>
    </p>
  );
};

// Keep the tooltip in the viewport: it opens toward the side with more room
const position = (target: Readonly<BarTarget>): JSX.CSSProperties => {
  const isRightHalf = target.x > globalThis.innerWidth / HALF;
  const isLowerHalf = target.y > globalThis.innerHeight / HALF;
  return {
    ...(isRightHalf
      ? { right: `${globalThis.innerWidth - target.x + POINTER_GAP}px` }
      : { left: `${target.x + POINTER_GAP}px` }),
    ...(isLowerHalf
      ? { bottom: `${globalThis.innerHeight - target.y}px` }
      : { top: `${target.y}px` }),
  };
};

/**
 * The tooltip of the bar under the pointer. It follows the pointer and
 * takes no pointer input of its own.
 *
 * @param props - The flame graph state.
 * @returns The tooltip, in a portal, while a bar is hovered.
 */
const FlamegraphTooltip = (props: { state: FlamegraphState }): JSX.Element => {
  const groupSize = (target: Readonly<BarTarget>): number | undefined => {
    const group = props.state.pane.collapsedMap().get(target.item);
    return group?.collapsed === true ? group.items.length : undefined;
  };
  return (
    <Show when={props.state.hovered()}>
      {(target) => (
        <Portal>
          <div
            class="pointer-events-none fixed z-50 max-w-md rounded-md border bg-fd-popover px-2.5 py-2 text-xs text-fd-popover-foreground shadow-md"
            data-slot="flamegraph-tooltip"
            role="tooltip"
            style={position(target())}
          >
            <p class="mb-1.5 font-medium break-all">
              {target().label}
              <Show when={groupSize(target())}>
                {(size) => (
                  <span class="block font-normal">
                    and {size()} similar items
                  </span>
                )}
              </Show>
            </p>
            <Show
              fallback={
                <ValueLines data={props.state.data()} target={target()} />
              }
              when={props.state.data().isDiffFlamegraph()}
            >
              <DiffTable data={props.state.data()} item={target().item} />
            </Show>
          </div>
        </Portal>
      )}
    </Show>
  );
};

export { FlamegraphTooltip };
