import type { ColumnFiltersState, SortingState } from "@tanstack/table-core";
import type { Accessor, Setter } from "solid-js";

import { createMemo, createSignal } from "solid-js";

import type { ColumnDef, Row, RowData, Table } from "./features";
import type { SearchProvider } from "./search";
import type { DatatableProps } from "./types";

import { datatableFeatures } from "./features";
import { createRowMatcher } from "./search";
import { fuseSearch } from "./search-fuse";
import { createTable, functionalUpdate } from "./tanstack/table";

interface DatatableTable<T extends RowData> {
  globalFilter: Accessor<string>;
  /** The rows after filtering and sorting. */
  rows: Accessor<Row<T>[]>;
  setGlobalFilter: Setter<string>;
  table: Table<T>;
}

const defaultSearch: SearchProvider = fuseSearch();

// A custom function, not arrIncludesSome, so that numeric and string cell
// values both compare through String()
function checklistFilter<T extends RowData>(
  row: Row<T>,
  columnId: string,
  filterValue: readonly string[],
): boolean {
  return filterValue.includes(String(row.getValue(columnId)));
}

function toQuery(value: unknown): string {
  return typeof value === "string" ? value : "";
}

// Checklist is the default variant. Give those columns the string-equality
// filter unless the consumer set one. Does not mutate the column.
function withChecklistFilter<T extends RowData>(
  column: ColumnDef<T>,
): ColumnDef<T> {
  const variant = column.meta?.filterVariant ?? "checklist";
  if (variant !== "checklist" || column.filterFn !== undefined) {
    return column;
  }
  return { ...column, filterFn: checklistFilter };
}

/**
 * Create the TanStack table of a datatable with its sorting, column filter
 * and global search state.
 * @param props - The props of the datatable; read reactively.
 * @returns The table, its visible rows and the global search signal.
 */
function createDatatableTable<T extends RowData>(
  props: DatatableProps<T>,
): DatatableTable<T> {
  // Follows `initialSorting`: a new value replaces what the user chose
  const [sorting, setSorting] = createSignal<SortingState>(
    () => props.initialSorting ?? [],
  );
  const [filters, setFilters] = createSignal<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = createSignal("");
  const isSearchEnabled = (): boolean => props.enableGlobalFilter !== false;
  const matchedRowIds = createRowMatcher({
    data: () => props.data,
    isEnabled: isSearchEnabled,
    provider: () => props.searchProvider ?? defaultSearch,
    query: globalFilter,
  });
  const columns = createMemo(() =>
    props.columns.map((column) => withChecklistFilter(column)),
  );
  const table = createTable({
    get columns() {
      return columns();
    },
    get data() {
      return props.data;
    },
    features: datatableFeatures,
    globalFilterFn: (row, _columnId, filterValue: unknown) =>
      !isSearchEnabled() ||
      typeof filterValue !== "string" ||
      filterValue.trim() === "" ||
      matchedRowIds().has(row.id),
    onColumnFiltersChange: (updater) => {
      setFilters((previous) => functionalUpdate(updater, previous));
    },
    onGlobalFilterChange: (updater: unknown) => {
      setGlobalFilter((previous) =>
        toQuery(functionalUpdate(updater, previous)),
      );
    },
    onSortingChange: (updater) => {
      // The setter sees writes not yet flushed, so updates in one batch
      // build on each other
      setSorting((previous) => {
        const next = functionalUpdate(updater, previous);
        props.onSortingChange?.(next);
        return next;
      });
    },
    state: {
      get columnFilters() {
        return props.enableColumnFilters === false ? [] : filters();
      },
      get globalFilter() {
        return isSearchEnabled() ? globalFilter() : "";
      },
      get sorting() {
        return props.enableSorting === false ? [] : sorting();
      },
    },
  });
  return {
    globalFilter,
    rows: () => table.getRowModel().rows,
    setGlobalFilter,
    table,
  };
}

export { createDatatableTable, type DatatableTable };
