import type { JSX } from "@solidjs/web";

import { cn } from "cn";
import { For, createMemo } from "solid-js";

import type { Cell, Row, RowData } from "./features";
import type { RowCursor } from "./row-cursor";
import type { DatatableProps } from "./types";

import { ariaBoolean, headerControls, presence } from "./attrs";
import { getColWidthStyle } from "./column-width";
import { bodyRowStyle, tdStyle, truncateStyle } from "./inline-styles";
import { FlexRender } from "./tanstack/table";

interface BodyCellProps<T extends RowData> {
  cell: Cell<T>;
  datatable: DatatableProps<T>;
}

interface BodyRowProps<T extends RowData> {
  cursor: RowCursor;
  /** The props of the datatable. */
  datatable: DatatableProps<T>;
  /** DOM id of the row; the table points at it with aria-activedescendant. */
  id: string | undefined;
  index: number;
  /** Undefined for a moment when a filter shortens the list. */
  row: Row<T> | undefined;
  /** Height of the row in px. */
  size: number;
  /** Offset of the row in px from the top of the body. */
  start: number;
}

const ROW_CLASS = cn(
  "border-fd-border hover:bg-fd-accent/60 border-b transition-colors",
  "data-clickable:cursor-pointer",
  "data-selected:bg-fd-primary/10 data-selected:hover:bg-fd-primary/15",
  "data-current:bg-fd-accent data-current:text-fd-accent-foreground",
  "data-current:outline-fd-ring data-current:outline-1 data-current:-outline-offset-1",
);

function BodyCell<T extends RowData>(props: BodyCellProps<T>): JSX.Element {
  // Same width inputs as the header cell, so the columns line up
  const width = createMemo(() =>
    getColWidthStyle({
      columnDef: props.cell.column.columnDef,
      controls: headerControls(props.cell.column, props.datatable),
      size: props.cell.column.getSize(),
    }),
  );
  return (
    <td class="px-3" data-slot="datatable-cell" style={tdStyle(width())}>
      <span style={truncateStyle}>
        <FlexRender cell={props.cell} />
      </span>
    </td>
  );
}

/** One virtualized row, positioned at its offset in the table body. */
function BodyRow<T extends RowData>(props: BodyRowProps<T>): JSX.Element {
  const isSelected = (): boolean =>
    props.cursor.selectedIndex() === props.index;
  const isClickable = (): boolean =>
    props.cursor.isEnabled() || props.datatable.onRowClick !== undefined;
  const rowClass = (): string | undefined =>
    props.row === undefined
      ? undefined
      : props.datatable.getRowClassName?.(props.row.original);

  return (
    <tr
      aria-selected={
        props.cursor.isEnabled() ? ariaBoolean(isSelected()) : undefined
      }
      class={cn(ROW_CLASS, rowClass())}
      data-clickable={presence(isClickable())}
      data-current={presence(props.cursor.currentIndex() === props.index)}
      data-index={props.index}
      data-selected={presence(isSelected())}
      data-slot="datatable-row"
      id={props.id}
      style={bodyRowStyle(props)}
      onClick={() => {
        if (props.row === undefined) {
          return;
        }
        props.cursor.onRowClick(props.index);
        props.datatable.onRowClick?.(props.row.original);
      }}
    >
      <For each={props.row?.getAllCells()}>
        {(cell) => <BodyCell cell={cell} datatable={props.datatable} />}
      </For>
    </tr>
  );
}

export { BodyRow };
