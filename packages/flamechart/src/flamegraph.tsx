import type { JSX } from "@solidjs/web";

import { createFlameTheme } from "@ryangreenup/echarts";
import { Show, createSignal, onCleanup, onSettled } from "solid-js";

import type { FlamegraphState } from "./create-flamegraph-state";
import type { FlamegraphProps } from "./types";

import { createFlamegraphState } from "./create-flamegraph-state";
import { FlamegraphHeader } from "./flamegraph-header";
import { FlamegraphMenu } from "./flamegraph-menu";
import { FlamegraphPane } from "./flamegraph-pane";
import { FlamegraphTooltip } from "./flamegraph-tooltip";
import { TopTable } from "./top-table";

// Below this width the table and the graph do not fit side by side
const MIN_WIDTH_FOR_SPLIT_VIEW = 800;

// A menu and a tooltip are placed at a point of the viewport, so they are
// stale once the page, or an element the graph is in, scrolls under them. A
// scroll inside the graph, such as of the table or the menu, moves no bar
const dismissOnScroll = (
  state: FlamegraphState,
  root: Readonly<{ element?: HTMLDivElement }>,
): void => {
  const dismiss = (event: Event): void => {
    const { target } = event;
    const movesGraph =
      !(target instanceof Node) ||
      root.element === undefined ||
      target.contains(root.element);
    if (movesGraph) {
      state.closeMenu();
      state.setHovered(undefined);
    }
  };
  globalThis.addEventListener("scroll", dismiss, true);
  onCleanup(() => {
    globalThis.removeEventListener("scroll", dismiss, true);
  });
};

/**
 * A flame graph of a profile, with a table of its symbols.
 *
 * A click on a bar opens a menu to focus the bar, copy its symbol or show
 * the symbol's sandwich view: its callers above it and its callees below.
 * The search highlights matching bars and filters the table. A diff profile
 * colors each bar by how its share changed.
 *
 * @param props - The profile and the embedding options.
 * @returns The flame graph.
 */
const Flamegraph = (props: FlamegraphProps): JSX.Element => {
  const state = createFlamegraphState(props);
  const theme = createFlameTheme();
  const [width, setWidth] = createSignal(Number.POSITIVE_INFINITY);
  const root: { element?: HTMLDivElement } = {};
  const observer = new ResizeObserver(() => {
    setWidth(root.element?.clientWidth ?? Number.POSITIVE_INFINITY);
  });
  onSettled(() => {
    if (root.element !== undefined) {
      observer.observe(root.element);
    }
  });
  onCleanup(() => {
    observer.disconnect();
  });
  dismissOnScroll(state, root);

  const isGraphOnly = (): boolean => props.showFlameGraphOnly === true;
  const hasTable = (): boolean =>
    !isGraphOnly() && state.paneView() !== "flame";
  const hasGraph = (): boolean => isGraphOnly() || state.paneView() !== "table";
  const isVertical = (): boolean =>
    props.vertical === true || width() < MIN_WIDTH_FOR_SPLIT_VIEW;

  return (
    <div
      ref={(element) => {
        root.element = element;
      }}
      class={["flex flex-col gap-3 text-sm text-fd-foreground", props.class]}
      data-slot="flamegraph"
    >
      <Show when={!isGraphOnly()}>
        <FlamegraphHeader
          extra={props.extraHeaderElements}
          isSticky={props.stickyHeader === true}
          state={state}
        />
      </Show>
      <div
        class={["flex gap-4", isVertical() ? "flex-col" : "items-start"]}
        data-slot="flamegraph-body"
      >
        <Show when={hasTable()}>
          <TopTable
            isLight={() => theme().isLight}
            state={state}
            onSort={props.onTableSort}
            onSymbolClick={(symbol) => {
              state.toggleSymbolSearch(symbol);
              props.onTableSymbolClick?.(symbol);
            }}
          />
        </Show>
        <Show when={hasGraph()}>
          <FlamegraphPane
            hasMenu={!isGraphOnly()}
            isCollapsingDisabled={props.disableCollapsing === true}
            state={state}
            onTextAlignSelected={props.onTextAlignSelected}
          />
        </Show>
      </div>
      <FlamegraphMenu
        getExtraButtons={(target) =>
          props.getExtraContextMenuButtons?.(target, state.data()) ?? []
        }
        state={state}
      />
      <FlamegraphTooltip state={state} />
    </div>
  );
};

export { Flamegraph };
