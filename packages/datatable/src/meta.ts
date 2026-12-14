/**
 * How the filter popover of a column behaves.
 *
 * - `checklist` (default): a searchable checkbox list of the unique values in
 *   the column, with select-all, a count for each value, and Clear and Apply.
 * - `text`: a debounced free-text "contains" filter, applied as the user types.
 * - `range`: debounced numeric minimum and maximum inputs, seeded from the
 *   smallest and largest value in the column, applied as the user types.
 */
type FilterVariant = "checklist" | "range" | "text";

/** What a datatable reads off the `meta` of a column definition. */
interface DatatableColumnMeta {
  /**
   * An exact CSS width (`"10rem"`). The column starts at this width, grows
   * with spare room and does not shrink below it. Without it the column
   * starts at the width of its header text and can shrink.
   */
  cssWidth?: string;
  /** Filter popover variant for this column. Defaults to `checklist`. */
  filterVariant?: FilterVariant;
  /**
   * When true (default), a `range` filter fills its missing bounds from the
   * smallest and largest value in the column.
   */
  rangeDefaultsToFacetedMinMax?: boolean;
  /** Size the column to its header text. */
  sizeToHeader?: boolean;
}

export type { DatatableColumnMeta, FilterVariant };
