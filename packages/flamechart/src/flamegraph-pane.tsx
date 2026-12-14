import type {
  FlameBarEvent,
  FlameDirection,
  LevelItem,
  TextAlign,
} from "@ryangreenup/echarts";
import type { JSX } from "@solidjs/web";

import ArrowDownIcon from "@lucide/solid/icons/arrow-down";
import ArrowUpIcon from "@lucide/solid/icons/arrow-up";
import { FlameChart } from "@ryangreenup/echarts";
import { Show } from "solid-js";

import type { FlamegraphState } from "./create-flamegraph-state";
import type { BarTarget } from "./types";

import { FlamegraphMetadata } from "./flamegraph-metadata";
import { FlamegraphToolbar } from "./flamegraph-toolbar";

interface FlamegraphPaneProps {
  state: FlamegraphState;
  /** Open the context menu on a click. Off when only the graph is shown. */
  hasMenu: boolean;
  isCollapsingDisabled: boolean;
  onTextAlignSelected: ((align: TextAlign) => void) | undefined;
}

interface TreeProps {
  state: FlamegraphState;
  root: LevelItem;
  direction: FlameDirection;
  hasMenu: boolean;
}

// Text that reads from bottom to top, beside a tree
const MARKER =
  "flex rotate-180 items-center gap-0.5 overflow-hidden px-0.5 text-xs whitespace-nowrap text-fd-muted-foreground [writing-mode:vertical-lr]";

/**
 * One tree of the pane, wired to the pane's zoom, colors and groups.
 *
 * @param props - The tree's root and direction, and the flame graph state.
 * @returns The chart.
 */
const Tree = (props: TreeProps): JSX.Element => {
  const pane = (): FlamegraphState["pane"] => props.state.pane;
  const trees = (): ReturnType<FlamegraphState["pane"]["trees"]> =>
    pane().trees();
  const zoom = (): ReturnType<FlamegraphState["pane"]["zoom"]> =>
    pane().zoom(props.direction);
  const target = (event: Readonly<FlameBarEvent>): BarTarget => ({
    direction: props.direction,
    item: event.item,
    label: event.label,
    totalViewTicks: trees().totalViewTicks,
    x: event.clientX,
    y: event.clientY,
  });
  return (
    <FlameChart
      class="min-w-0 flex-1"
      collapsedMap={pane().collapsedMap()}
      colorScheme={pane().colorScheme()}
      data={props.state.data()}
      direction={props.direction}
      focusedLevel={zoom().focusedLevel}
      matchedLabels={props.state.matchedLabels()}
      rangeMax={zoom().max}
      rangeMin={zoom().min}
      root={props.root}
      symbolLabel={pane().symbolLabel()}
      textAlign={pane().textAlign()}
      // A diff keeps its colors in every view, so they use the whole profile
      totalColorTicks={
        props.state.data().isDiffFlamegraph()
          ? trees().totalProfileTicks
          : trees().totalViewTicks
      }
      totalTicksRight={trees().totalProfileTicksRight}
      totalViewTicks={trees().totalViewTicks}
      onBackgroundClick={props.state.closeMenu}
      onBarClick={(event) => {
        if (props.hasMenu) {
          props.state.openMenu(target(event));
        }
      }}
      onBarHover={(event) => {
        if (!props.state.isMenuOpen()) {
          props.state.setHovered(target(event));
        }
      }}
      onBarLeave={() => {
        props.state.setHovered(undefined);
      }}
    />
  );
};

/**
 * A flame graph pane: what it shows, its controls and its tree. In the
 * sandwich view the callers of the symbol are drawn above its callees.
 *
 * @param props - The flame graph state.
 * @returns The pane.
 */
const FlamegraphPane = (props: FlamegraphPaneProps): JSX.Element => {
  const trees = (): ReturnType<FlamegraphState["pane"]["trees"]> =>
    props.state.pane.trees();
  return (
    <section class="min-w-0 flex-1" data-slot="flamegraph-pane">
      <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
        <FlamegraphMetadata state={props.state} />
        <FlamegraphToolbar
          isCollapsingDisabled={props.isCollapsingDisabled}
          state={props.state}
          onTextAlignSelected={props.onTextAlignSelected}
        />
      </div>
      <Show when={trees().callersRoot}>
        {(root) => (
          <div class="mb-5 flex" data-slot="flamegraph-callers">
            <div class={MARKER}>
              Callers
              <ArrowDownIcon aria-hidden="true" class="size-3 rotate-180" />
            </div>
            <Tree
              direction="parents"
              hasMenu={props.hasMenu}
              root={root()}
              state={props.state}
            />
          </div>
        )}
      </Show>
      <Show when={trees().root}>
        {(root) => (
          <div class="flex" data-slot="flamegraph-callees">
            <Show when={trees().callersRoot}>
              <div class={`${MARKER} justify-end`}>
                <ArrowUpIcon aria-hidden="true" class="size-3 rotate-180" />
                Callees
              </div>
            </Show>
            <Tree
              direction="children"
              hasMenu={props.hasMenu}
              root={root()}
              state={props.state}
            />
          </div>
        )}
      </Show>
    </section>
  );
};

export { FlamegraphPane };
