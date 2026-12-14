import type { JSX } from "@solidjs/web";

import { Match, Switch } from "solid-js";

import type { Column, RowData } from "./features";
import type { FilterVariant } from "./meta";

import { columnLabel } from "./attrs";
import { DebouncedInput } from "./debounced-input";
import { ChecklistFilter } from "./filter-checklist";
import { RangeFilter } from "./filter-range";

interface ColumnFilterBodyProps<T extends RowData> {
  column: Column<T>;
  /** Called when the filter is done and its popover can close. */
  onDone: () => void;
  variant: FilterVariant;
}

function filterText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Debounced free-text "contains" filter, applied as the user types. */
function TextFilter<T extends RowData>(props: {
  column: Column<T>;
}): JSX.Element {
  return (
    <DebouncedInput
      aria-label={`Filter ${columnLabel(props.column)}`}
      placeholder="Type to filter..."
      value={filterText(props.column.getFilterValue())}
      onValueChange={(value) => {
        props.column.setFilterValue(value === "" ? undefined : value);
      }}
    />
  );
}

/** The filter of a column, by the filter variant of the column. */
function ColumnFilterBody<T extends RowData>(
  props: ColumnFilterBodyProps<T>,
): JSX.Element {
  return (
    <Switch>
      <Match when={props.variant === "checklist"}>
        <ChecklistFilter column={props.column} onDone={props.onDone} />
      </Match>
      <Match when={props.variant === "range"}>
        <RangeFilter column={props.column} />
      </Match>
      <Match when={props.variant === "text"}>
        <TextFilter column={props.column} />
      </Match>
    </Switch>
  );
}

export { ColumnFilterBody };
