import type { JSX } from "@solidjs/web";

import { Show } from "solid-js";

import type { DatatableTable } from "./create-table";
import type { RowData } from "./features";
import type { DatatableProps } from "./types";

import { DownloadButton } from "./download-button";
import { Input } from "./ui/input";

interface ChromeProps<T extends RowData> {
  /** The props of the datatable. */
  datatable: DatatableProps<T>;
  state: DatatableTable<T>;
}

/** Row above the table: the global search and the CSV download. */
function DatatableToolbar<T extends RowData>(
  props: ChromeProps<T>,
): JSX.Element {
  const hasSearch = (): boolean => props.datatable.enableGlobalFilter !== false;
  const hasDownload = (): boolean => props.datatable.enableDownload !== false;
  return (
    <Show when={hasSearch() || hasDownload()}>
      <div
        class="flex items-center justify-between gap-2"
        data-slot="datatable-toolbar"
      >
        <Show fallback={<span />} when={hasSearch()}>
          <Input
            aria-label="Search all columns"
            class="max-w-xs"
            data-slot="datatable-search"
            placeholder={
              props.datatable.searchPlaceholder ?? "Search all columns..."
            }
            type="search"
            value={props.state.globalFilter()}
            onInput={(event) => {
              props.state.setGlobalFilter(event.currentTarget.value);
            }}
          />
        </Show>
        <Show when={hasDownload()}>
          <DownloadButton
            columns={props.datatable.columns}
            filename={props.datatable.downloadFilename ?? "table-data.csv"}
            rows={props.state.rows}
          />
        </Show>
      </div>
    </Show>
  );
}

/** Row below the table: how many rows the filters leave. */
function DatatableFooter<T extends RowData>(
  props: ChromeProps<T>,
): JSX.Element {
  const shown = (): number => props.state.rows().length;
  const isFiltered = (): boolean => shown() !== props.datatable.data.length;
  return (
    <div
      class="text-fd-muted-foreground flex items-center justify-between gap-2 text-xs"
      data-slot="datatable-footer"
    >
      <span data-slot="datatable-count">
        Showing {shown()} of {props.datatable.data.length} rows
      </span>
      <Show when={props.datatable.enableDownload !== false && isFiltered()}>
        <span>Download includes {shown()} filtered rows</span>
      </Show>
    </div>
  );
}

export { DatatableFooter, DatatableToolbar };
