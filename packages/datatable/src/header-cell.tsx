import type { JSX } from "@solidjs/web";

import { Show, createMemo } from "solid-js";

import type { SortDirection } from "./attrs";
import type { Header, RowData } from "./features";
import type { DatatableProps } from "./types";

import { ariaSort, columnLabel, headerControls, presence } from "./attrs";
import { ColumnFilter } from "./column-filter";
import { getColWidthStyle } from "./column-width";
import {
  headerCellInnerStyle,
  sortButtonStyle,
  thStyle,
  truncateStyle,
} from "./inline-styles";
import { SortIndicator } from "./sort-indicator";
import { FlexRender } from "./tanstack/table";

interface HeaderCellProps<T extends RowData> {
  /** The props of the datatable. */
  datatable: DatatableProps<T>;
  header: Header<T>;
}

/** One column header: the sort button and the filter trigger. */
function HeaderCell<T extends RowData>(props: HeaderCellProps<T>): JSX.Element {
  const column = (): Header<T>["column"] => props.header.column;
  const controls = createMemo(() => headerControls(column(), props.datatable));
  const width = createMemo(() =>
    getColWidthStyle({
      columnDef: column().columnDef,
      controls: controls(),
      size: props.header.getSize(),
    }),
  );
  const sorted = (): SortDirection =>
    controls().canSort && column().getIsSorted();

  return (
    <th
      aria-label={columnLabel(column())}
      aria-sort={controls().canSort ? ariaSort(sorted()) : undefined}
      class="text-fd-muted-foreground h-10 text-xs font-medium"
      data-filtered={presence(column().getFilterValue() !== undefined)}
      data-slot="datatable-head"
      style={thStyle(width())}
    >
      <Show when={!props.header.isPlaceholder}>
        <div style={headerCellInnerStyle}>
          <button
            class="enabled:hover:text-fd-foreground focus-visible:outline-fd-ring flex h-10 items-center gap-1 px-3 text-start outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 enabled:cursor-pointer data-sorted:text-fd-foreground"
            data-slot="datatable-sort"
            data-sorted={sorted() === false ? undefined : sorted()}
            disabled={!controls().canSort}
            style={sortButtonStyle}
            title={columnLabel(column())}
            type="button"
            onClick={(event) => {
              column().getToggleSortingHandler()?.(event);
            }}
          >
            <span style={truncateStyle}>
              <FlexRender header={props.header} />
            </span>
            <SortIndicator sorted={sorted()} />
          </button>
          <Show when={controls().canFilter}>
            <ColumnFilter column={column()} />
          </Show>
        </div>
      </Show>
    </th>
  );
}

export { HeaderCell };
