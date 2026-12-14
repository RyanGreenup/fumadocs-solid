import type { JSX } from "@solidjs/web";

import { For } from "solid-js";

import type { Table, RowData } from "./features";
import type { DatatableProps } from "./types";

import { HeaderCell } from "./header-cell";
import { headerRowStyle, theadStyle } from "./inline-styles";

interface DatatableHeadProps<T extends RowData> {
  /** The props of the datatable. */
  datatable: DatatableProps<T>;
  /** Ref callback; the virtualizer needs the height of the header. */
  setElement: (element: HTMLElement) => void;
  table: Table<T>;
}

/** The sticky header: one row for each header group of the table. */
function DatatableHead<T extends RowData>(
  props: DatatableHeadProps<T>,
): JSX.Element {
  return (
    <thead
      ref={props.setElement}
      class="bg-fd-muted border-fd-border sticky top-0 z-10 border-b"
      data-slot="datatable-header"
      style={theadStyle}
    >
      <For each={props.table.getHeaderGroups()}>
        {(group) => (
          <tr style={headerRowStyle}>
            <For each={group.headers}>
              {(header) => (
                <HeaderCell datatable={props.datatable} header={header} />
              )}
            </For>
          </tr>
        )}
      </For>
    </thead>
  );
}

export { DatatableHead };
