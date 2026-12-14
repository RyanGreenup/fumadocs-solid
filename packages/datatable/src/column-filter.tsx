import type { JSX } from "@solidjs/web";

import ListFilterIcon from "@lucide/solid/icons/list-filter";
import { cn } from "cn";
import { createSignal } from "solid-js";

import type { Column, RowData } from "./features";
import type { FilterVariant } from "./meta";

import { columnLabel, presence } from "./attrs";
import { ColumnFilterBody } from "./column-filter-body";
import { buttonClass } from "./ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

interface ColumnFilterProps<T extends RowData> {
  column: Column<T>;
}

/**
 * Filter button of a column header, with the filter in a popover.
 *
 * The popover content is portaled to the document body, so it is not a
 * descendant of the table root.
 */
function ColumnFilter<T extends RowData>(
  props: ColumnFilterProps<T>,
): JSX.Element {
  const [isOpen, setIsOpen] = createSignal(false);
  const variant = (): FilterVariant =>
    props.column.columnDef.meta?.filterVariant ?? "checklist";
  const label = (): string => `Filter ${columnLabel(props.column)}`;

  return (
    <Popover
      open={isOpen()}
      onOpenChange={(open) => {
        setIsOpen(open);
      }}
    >
      <PopoverTrigger
        aria-label={label()}
        class={cn(
          buttonClass({ size: "icon-xs", variant: "ghost" }),
          "text-fd-muted-foreground data-filtered:text-fd-primary me-1",
        )}
        data-filtered={presence(props.column.getFilterValue() !== undefined)}
        data-slot="datatable-filter-trigger"
        title="Filter column"
      >
        <ListFilterIcon aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent aria-label={label()} class="w-64">
        {/* The popover owns the data-slot of its content, so the slot is on a wrapper */}
        <div
          class="flex flex-col gap-2 text-start"
          data-slot="datatable-filter-content"
          data-variant={variant()}
        >
          <ColumnFilterBody
            column={props.column}
            variant={variant()}
            onDone={() => {
              setIsOpen(false);
            }}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

export { ColumnFilter };
