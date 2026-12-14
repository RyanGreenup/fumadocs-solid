import type { JSX } from "@solidjs/web";

import { cn } from "cn";
import { For, createUniqueId } from "solid-js";

import type { DatatableProps, RowData } from "./types";

import { BodyRow } from "./body-row";
import { createDatatable } from "./create-datatable";
import { DatatableFooter, DatatableToolbar } from "./datatable-chrome";
import { DatatableHead } from "./datatable-head";
import {
  rootStyle,
  scrollContainerStyle,
  tableStyle,
  tbodyStyle,
} from "./inline-styles";

/**
 * Virtualized data table on TanStack Table and TanStack Virtual.
 *
 * It sorts from the column headers, searches all columns with a fuzzy
 * search, filters each column from a popover, downloads the visible rows as
 * CSV and moves through rows with the keyboard. Only the rows in view are in
 * the DOM, so it needs a bounded height: set `height`, or bound the root
 * with `class`.
 */
function Datatable<T extends RowData>(props: DatatableProps<T>): JSX.Element {
  const tableId = createUniqueId();
  const { cursor, state, virtual } = createDatatable(props);
  const rowId = (index: number): string | undefined =>
    cursor.isEnabled() && index >= 0 ? `${tableId}-row-${index}` : undefined;
  const gridProps = (): JSX.HTMLAttributes<HTMLTableElement> =>
    cursor.isEnabled()
      ? {
          "aria-activedescendant": rowId(cursor.currentIndex()),
          "aria-multiselectable": "false",
          role: "grid",
          tabindex: 0,
        }
      : {};

  return (
    <div
      class={cn("text-fd-foreground gap-2 text-sm", props.class)}
      data-slot="datatable"
      style={rootStyle(props.height)}
    >
      <DatatableToolbar datatable={props} state={state} />
      <div
        ref={virtual.setScrollElement}
        class="border-fd-border bg-fd-card rounded-xl border"
        data-slot="datatable-scroll"
        style={scrollContainerStyle}
      >
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- gridProps gives the table the interactive grid role whenever the handler acts */}
        <table
          class="focus-visible:outline-fd-ring outline-none focus-visible:outline-2 focus-visible:-outline-offset-2"
          data-slot="datatable-table"
          style={tableStyle}
          onKeyDown={cursor.onKeyDown}
          {...gridProps()}
        >
          <DatatableHead
            datatable={props}
            setElement={virtual.setHeaderElement}
            table={state.table}
          />
          <tbody
            data-slot="datatable-body"
            style={tbodyStyle(virtual.virtualizer.getTotalSize())}
          >
            <For each={virtual.virtualizer.getVirtualItems()}>
              {(item) => (
                <BodyRow
                  cursor={cursor}
                  datatable={props}
                  id={rowId(item.index)}
                  index={item.index}
                  row={state.rows()[item.index]}
                  size={item.size}
                  start={item.start}
                />
              )}
            </For>
          </tbody>
        </table>
      </div>
      <DatatableFooter datatable={props} state={state} />
    </div>
  );
}

export { Datatable };
