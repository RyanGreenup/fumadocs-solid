import type { SortingState } from "@tanstack/table-core";

import type { ColumnDef, RowData } from "./features";
import type { DatatableKeymap } from "./keyboard";
import type { SearchProvider } from "./search";

interface DatatableProps<T extends RowData> {
  class?: string;
  columns: ColumnDef<T>[];
  data: T[];
  /** Filename for the CSV download. Defaults to `table-data.csv`. */
  downloadFilename?: string;
  /** Show a filter popover in each column header. Defaults to true. */
  enableColumnFilters?: boolean;
  /** Show the CSV download button. Defaults to true. */
  enableDownload?: boolean;
  /** Show the global search input. Defaults to true. */
  enableGlobalFilter?: boolean;
  /** Move through rows with the keyboard. Defaults to true. */
  enableKeyboardNavigation?: boolean;
  /** Sort from the column headers. Defaults to true. */
  enableSorting?: boolean;
  /** Row height in px for the virtualizer. Defaults to 48. */
  estimateSize?: () => number;
  getRowClassName?: (row: T) => string | undefined;
  /**
   * CSS height of the root element. Virtualization needs a bounded height:
   * set this, or bound the height of the root with `class`.
   */
  height?: string;
  /**
   * The sort the table starts with, as `[{ id, desc }]`. The user can still
   * change it.
   */
  initialSorting?: SortingState;
  /** Key descriptor to action map. Replaces the default keymap. */
  keymap?: DatatableKeymap;
  /** Called as the highlighted row moves; `row` is undefined when cleared. */
  onCurrentRowChange?: (row: T | undefined, index: number) => void;
  onRowClick?: (row: T) => void;
  /** Called when the user changes the sort from a column header. */
  onSortingChange?: (sorting: SortingState) => void;
  /** Called when a row is committed with Enter, Space or a click. */
  onRowSelect?: (row: T, index: number) => void;
  /** Rows rendered beyond each edge of the viewport. Defaults to 5. */
  overscan?: number;
  scrollAlign?: "auto" | "center" | "end" | "start";
  scrollBehavior?: "auto" | "smooth";
  /** Scroll this row into view when the value is set or changes. */
  scrollToIndex?: number;
  /** Placeholder of the global search input. */
  searchPlaceholder?: string;
  /**
   * The engine behind the global search. Defaults to `fuseSearch()`. Pass
   * `fuzzysortSearch()` or a function of your own. Keep the same function
   * between renders: a new one rebuilds the index.
   */
  searchProvider?: SearchProvider;
  /** Commit a row as soon as it is highlighted. Defaults to false. */
  selectionFollowsCurrent?: boolean;
}

export type { DatatableProps };
export type { RowData } from "./features";
