import type { JSX } from "@solidjs/web";

import RotateCcwIcon from "@lucide/solid/icons/rotate-ccw";
import SearchIcon from "@lucide/solid/icons/search";
import XIcon from "@lucide/solid/icons/x";
import { Input, InputClear, InputGroup } from "@ui-sdk/solid/input";
import { For } from "solid-js";

import type { FlamegraphState } from "./create-flamegraph-state";
import type { PaneView } from "./types";

import { Button, buttonClass } from "./ui/button";
import { SegmentedControl, SegmentedControlItem } from "./ui/segmented";

interface FlamegraphHeaderProps {
  state: FlamegraphState;
  /** Rendered before the search. */
  extra?: JSX.Element;
  isSticky: boolean;
}

const VIEWS: readonly { label: string; value: PaneView }[] = [
  { label: "Top Table", value: "table" },
  { label: "Flame Graph", value: "flame" },
  { label: "Both", value: "both" },
];

const toPaneView = (value: string | null): PaneView =>
  VIEWS.find((view) => view.value === value)?.value ?? "both";

/**
 * The header of a flame graph: the search, the reset button and the switch
 * between the table, the graph and both.
 *
 * @param props - The flame graph state and the caller's extra elements.
 * @returns The header.
 */
const FlamegraphHeader = (props: FlamegraphHeaderProps): JSX.Element => (
  <div
    class={[
      "flex flex-wrap items-center gap-2",
      props.isSticky && "sticky top-0 z-10 bg-fd-background py-2",
    ]}
    data-slot="flamegraph-header"
  >
    {props.extra}
    <InputGroup class="flex h-8 min-w-52 flex-1 basis-72 items-center gap-1.5 rounded-md border border-fd-border bg-fd-background ps-2.5 pe-1 text-fd-foreground transition-colors focus-within:border-fd-ring focus-within:ring-2 focus-within:ring-fd-ring/30">
      <SearchIcon
        aria-hidden="true"
        class="size-4 shrink-0 text-fd-muted-foreground"
      />
      <Input
        aria-label="Search"
        autocomplete="off"
        class="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-fd-muted-foreground [&::-webkit-search-cancel-button]:hidden"
        placeholder="Search. Regex or fuzzy, comma separates terms"
        spellcheck={false}
        type="search"
        value={props.state.searchText()}
        onValueChange={(value, details) => {
          // Clearing applies at once; typing is debounced
          if (details.reason === "clear-press") {
            props.state.setSearch("");
          } else {
            props.state.typeSearch(value);
          }
        }}
      />
      <InputClear
        aria-label="Clear search"
        class={buttonClass({ size: "icon-xs", variant: "ghost" })}
        disabled={props.state.searchText() === ""}
      >
        <XIcon aria-hidden="true" />
      </InputClear>
    </InputGroup>
    <Button
      disabled={!props.state.canReset()}
      title="Reset focus, sandwich and search"
      variant="outline"
      onClick={() => {
        props.state.reset();
      }}
    >
      <RotateCcwIcon aria-hidden="true" />
      Reset view
    </Button>
    <SegmentedControl
      aria-label="View"
      value={props.state.paneView()}
      onValueChange={(value) => {
        props.state.setPaneView(toPaneView(value));
      }}
    >
      <For each={VIEWS}>
        {(view) => (
          <SegmentedControlItem value={view.value}>
            {view.label}
          </SegmentedControlItem>
        )}
      </For>
    </SegmentedControl>
  </div>
);

export { FlamegraphHeader };
