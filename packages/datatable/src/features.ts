import type {
  Cell as TableCell,
  CellData,
  Column as TableColumn,
  ColumnDef as TableColumnDef,
  Header as TableHeader,
  Row as TableRow,
  RowData,
  Table as TableInstance,
} from "@tanstack/table-core";

import type { DatatableColumnMeta } from "./meta";

import {
  columnFacetingFeature,
  columnFilteringFeature,
  columnSizingFeature,
  createFacetedMinMaxValues,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_arrIncludes,
  filterFn_equals,
  filterFn_inDateRange,
  filterFn_inNumberRange,
  filterFn_includesString,
  filterFn_weakEquals,
  globalFilteringFeature,
  metaHelper,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
} from "./tanstack/table";

/**
 * The TanStack Table features of a datatable: sorting, column filters with
 * faceted values, global search and column sizes. The filter and sort
 * functions are the ones that `auto` can pick for a column, so a column
 * without `filterFn` or `sortFn` behaves as it did with every built-in
 * registered.
 */
const datatableFeatures = tableFeatures({
  columnFacetingFeature,
  columnFilteringFeature,
  columnMeta: metaHelper<DatatableColumnMeta>(),
  columnSizingFeature,
  facetedMinMaxValues: createFacetedMinMaxValues(),
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  filterFns: {
    arrIncludes: filterFn_arrIncludes,
    equals: filterFn_equals,
    inDateRange: filterFn_inDateRange,
    inNumberRange: filterFn_inNumberRange,
    includesString: filterFn_includesString,
    weakEquals: filterFn_weakEquals,
  },
  filteredRowModel: createFilteredRowModel(),
  globalFilteringFeature,
  rowSortingFeature,
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
  sortedRowModel: createSortedRowModel(),
});

type DatatableFeatures = typeof datatableFeatures;

/** A column definition of a datatable whose rows are `T`. */
type ColumnDef<
  T extends RowData,
  TValue extends CellData = CellData,
> = TableColumnDef<DatatableFeatures, T, TValue>;
type Cell<T extends RowData, TValue extends CellData = CellData> = TableCell<
  DatatableFeatures,
  T,
  TValue
>;
type Column<
  T extends RowData,
  TValue extends CellData = CellData,
> = TableColumn<DatatableFeatures, T, TValue>;
type Header<
  T extends RowData,
  TValue extends CellData = CellData,
> = TableHeader<DatatableFeatures, T, TValue>;
type Row<T extends RowData> = TableRow<DatatableFeatures, T>;
type Table<T extends RowData> = TableInstance<DatatableFeatures, T>;

export { datatableFeatures };
export type { Cell, Column, ColumnDef, DatatableFeatures, Header, Row, Table };
export type { RowData } from "@tanstack/table-core";
