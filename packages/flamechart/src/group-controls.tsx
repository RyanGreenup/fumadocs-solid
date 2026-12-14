import type { JSX } from "@solidjs/web";

import CheckIcon from "@lucide/solid/icons/check";
import ChevronsDownUpIcon from "@lucide/solid/icons/chevrons-down-up";
import ChevronsUpDownIcon from "@lucide/solid/icons/chevrons-up-down";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/solid/checkbox";

import type { FlamegraphState } from "./create-flamegraph-state";

import { Button } from "./ui/button";

/**
 * The controls of the collapsible groups: expand all, collapse all, and
 * whether to group at all.
 *
 * @param props - The flame graph state.
 * @returns The controls.
 */
const GroupControls = (props: { state: FlamegraphState }): JSX.Element => {
  const pane = (): FlamegraphState["pane"] => props.state.pane;
  // Collapsing is not supported in the sandwich view
  const canGroup = (): boolean =>
    pane().isCollapsing() &&
    props.state.sandwichItem() === undefined &&
    pane().collapsedMap().size() > 0;
  return (
    <>
      <Button
        aria-label="Expand all groups"
        disabled={!canGroup()}
        size="icon-sm"
        title="Expand all groups"
        variant="outline"
        onClick={() => {
          pane().setCollapsedMap(
            pane().collapsedMap().setAllCollapsedStatus(false),
          );
        }}
      >
        <ChevronsUpDownIcon aria-hidden="true" />
      </Button>
      <Button
        aria-label="Collapse all groups"
        disabled={!canGroup()}
        size="icon-sm"
        title="Collapse all groups"
        variant="outline"
        onClick={() => {
          pane().setCollapsedMap(
            pane().collapsedMap().setAllCollapsedStatus(true),
          );
        }}
      >
        <ChevronsDownUpIcon aria-hidden="true" />
      </Button>
      {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- Checkbox renders the control */}
      <label
        class="flex cursor-pointer items-center gap-2 text-sm"
        title="Group a parent with its only child when the child has more than 99% of its value"
      >
        <Checkbox
          checked={pane().isCollapsing()}
          class="inline-flex size-4 shrink-0 items-center justify-center rounded-sm border border-fd-border bg-fd-background text-fd-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-fd-ring data-checked:border-fd-primary data-checked:bg-fd-primary"
          onCheckedChange={(checked) => {
            pane().setCollapsing(checked === true);
          }}
        >
          <CheckboxIndicator aria-hidden="true">
            <CheckIcon class="size-3" />
          </CheckboxIndicator>
        </Checkbox>
        Group similar
      </label>
    </>
  );
};

export { GroupControls };
