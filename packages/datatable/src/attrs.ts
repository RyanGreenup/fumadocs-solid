import type { HeaderControlFlags } from "./column-width";
import type { Column, RowData } from "./features";
import type { DatatableProps } from "./types";

type SortDirection = "asc" | "desc" | false;

type FeatureFlags<T extends RowData> = Pick<
  DatatableProps<T>,
  "enableColumnFilters" | "enableSorting"
>;

/**
 * Value of a boolean data attribute.
 * @param isPresent - Whether the attribute is on the element.
 * @returns An empty string to render the bare attribute, or undefined to
 *   leave it out.
 */
function presence(isPresent: boolean): "" | undefined {
  return isPresent ? "" : undefined;
}

/**
 * Value of a true-or-false ARIA attribute.
 * @param isOn - The state to report.
 * @returns The ARIA token.
 */
function ariaBoolean(isOn: boolean): "false" | "true" {
  return isOn ? "true" : "false";
}

/**
 * Name of a column for labels.
 * @param column - The TanStack column.
 * @returns The header when it is a string, otherwise the column id.
 */
function columnLabel<T extends RowData>(column: Column<T>): string {
  const { header } = column.columnDef;
  return typeof header === "string" ? header : column.id;
}

/**
 * Which header controls a column shows.
 * @param column - The TanStack column.
 * @param flags - The feature props of the datatable.
 * @returns Whether the column sorts and whether it filters.
 */
function headerControls<T extends RowData>(
  column: Column<T>,
  flags: FeatureFlags<T>,
): Required<HeaderControlFlags> {
  return {
    canFilter: flags.enableColumnFilters !== false && column.getCanFilter(),
    canSort: flags.enableSorting !== false && column.getCanSort(),
  };
}

/**
 * The `aria-sort` value of a sort direction.
 * @param sorted - The direction from TanStack; false when not sorted.
 * @returns The ARIA token.
 */
function ariaSort(sorted: SortDirection): "ascending" | "descending" | "none" {
  if (sorted === false) {
    return "none";
  }
  return sorted === "asc" ? "ascending" : "descending";
}

export {
  ariaBoolean,
  ariaSort,
  columnLabel,
  headerControls,
  presence,
  type SortDirection,
};
