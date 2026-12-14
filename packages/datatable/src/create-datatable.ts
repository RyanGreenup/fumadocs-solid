import type { DatatableTable } from "./create-table";
import type { VirtualRows } from "./create-virtual-rows";
import type { RowCursor } from "./row-cursor";
import type { DatatableProps, RowData } from "./types";

import { createDatatableTable } from "./create-table";
import { createVirtualRows } from "./create-virtual-rows";
import { createRowCursor } from "./row-cursor";

interface DatatableState<T extends RowData> {
  cursor: RowCursor;
  state: DatatableTable<T>;
  virtual: VirtualRows;
}

/**
 * Create the table, the row virtualizer and the keyboard cursor of a
 * datatable, and connect the cursor to the virtualizer.
 * @param props - The props of the datatable; read reactively.
 * @returns The three parts of the state of the datatable.
 */
function createDatatable<T extends RowData>(
  props: DatatableProps<T>,
): DatatableState<T> {
  const state = createDatatableTable(props);
  const virtual = createVirtualRows(props, () => state.rows().length);
  const cursor = createRowCursor({
    pageSize: virtual.pageSize,
    props,
    rows: state.rows,
    scrollToRow: (index) => {
      virtual.virtualizer.scrollToIndex(index, {
        align: "auto",
        behavior: "auto",
      });
    },
  });
  return { cursor, state, virtual };
}

export { createDatatable };
