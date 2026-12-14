import type { SymbolLabel, TextAlign } from "@ryangreenup/echarts";
import type { JSX } from "@solidjs/web";

import TextAlignEndIcon from "@lucide/solid/icons/text-align-end";
import TextAlignStartIcon from "@lucide/solid/icons/text-align-start";
import { Separator } from "@ui-sdk/solid/separator";
import { Show } from "solid-js";

import type { FlamegraphState } from "./create-flamegraph-state";

import { ColorLegend, ColorSchemeSelect } from "./color-scheme-select";
import { GroupControls } from "./group-controls";
import { SegmentedControl, SegmentedControlItem } from "./ui/segmented";

const SEPARATOR = "h-5 w-px self-center bg-fd-border";

interface FlamegraphToolbarProps {
  state: FlamegraphState;
  /** Called when the text alignment changes. */
  onTextAlignSelected: ((align: TextAlign) => void) | undefined;
  /** Whether grouping is turned off for the whole flame graph. */
  isCollapsingDisabled: boolean;
}

const toTextAlign = (value: string | null): TextAlign =>
  value === "right" ? "right" : "left";

const toSymbolLabel = (value: string | null): SymbolLabel =>
  value === "name" ? "name" : "full";

/**
 * The controls of one flame graph pane: color scheme, groups, text
 * alignment and how much of a symbol to show.
 *
 * @param props - The flame graph state.
 * @returns The toolbar.
 */
const FlamegraphToolbar = (props: FlamegraphToolbarProps): JSX.Element => {
  const pane = (): FlamegraphState["pane"] => props.state.pane;
  return (
    <div
      class="flex flex-wrap items-center gap-2"
      data-slot="flamegraph-toolbar"
    >
      <ColorLegend scheme={pane().colorScheme()} />
      <ColorSchemeSelect
        isDiff={props.state.data().isDiffFlamegraph()}
        value={pane().colorScheme()}
        onChange={pane().setColorScheme}
      />
      <Show when={!props.isCollapsingDisabled}>
        <Separator class={SEPARATOR} orientation="vertical" />
        <GroupControls state={props.state} />
      </Show>
      <Separator class={SEPARATOR} orientation="vertical" />
      <SegmentedControl
        aria-label="Text alignment"
        value={pane().textAlign()}
        onValueChange={(value) => {
          const align = toTextAlign(value);
          pane().setTextAlign(align);
          props.onTextAlignSelected?.(align);
        }}
      >
        <SegmentedControlItem aria-label="Align text left" value="left">
          <TextAlignStartIcon aria-hidden="true" />
        </SegmentedControlItem>
        <SegmentedControlItem aria-label="Align text right" value="right">
          <TextAlignEndIcon aria-hidden="true" />
        </SegmentedControlItem>
      </SegmentedControl>
      <SegmentedControl
        aria-label="Symbol label"
        value={pane().symbolLabel()}
        onValueChange={(value) => {
          pane().setSymbolLabel(toSymbolLabel(value));
        }}
      >
        <SegmentedControlItem value="full">Full</SegmentedControlItem>
        <SegmentedControlItem value="name">Name</SegmentedControlItem>
      </SegmentedControl>
    </div>
  );
};

export { FlamegraphToolbar };
