import type { Accessor } from "solid-js";

import { createMemo } from "solid-js";

import { isPrimitive } from "./primitive";

/** One table row as the global search sees it. */
interface SearchRow {
  /** The TanStack row id: the index of the row in `data`, as a string. */
  readonly rowId: string;
  /** Every value of the row, flattened into one string. */
  readonly text: string;
}

/**
 * Finds the rows that match a query.
 * @param query - The trimmed, non-empty text from the search input.
 * @returns The `rowId` of each matching row, in any order.
 */
type SearchIndex = (query: string) => Iterable<string>;

/**
 * Builds a search index over the rows of the table.
 *
 * The datatable calls the provider once for each new `data` array and calls
 * the index it returns once for each new query, so the costly setup belongs
 * in the provider and not in the index.
 * @param rows - Every row of the table.
 * @returns The index that answers queries over those rows.
 */
type SearchProvider = (rows: readonly SearchRow[]) => SearchIndex;

interface RowMatcherOptions<T> {
  data: Accessor<readonly T[]>;
  isEnabled: Accessor<boolean>;
  provider: Accessor<SearchProvider>;
  query: Accessor<string>;
}

/**
 * Flatten a row value into one searchable string.
 * @param value - A cell value, a row object or an array of either.
 * @returns The primitive values found, joined with spaces. Dates use their
 *   ISO form; functions and symbols give an empty string.
 */
function toSearchableText(value: unknown): string {
  if (isPrimitive(value)) {
    return String(value);
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value !== "object" || value === null) {
    return "";
  }
  const entries: unknown[] = Array.isArray(value)
    ? value
    : Object.values(value);
  return entries
    .map((entry) => toSearchableText(entry))
    .filter((text) => text !== "")
    .join(" ");
}

/**
 * Track which rows match the global search.
 * @param options - Accessors for the data, the query, the search provider
 *   and whether the search is on.
 * @returns An accessor of the ids of the matching rows. The set is empty
 *   when the search is off or the query is blank.
 */
function createRowMatcher<T>(
  options: RowMatcherOptions<T>,
): Accessor<ReadonlySet<string>> {
  const searchRows = createMemo<SearchRow[]>(() =>
    options.data().map((row, index) => ({
      rowId: String(index),
      text: toSearchableText(row),
    })),
  );
  const index = createMemo(() => options.provider()(searchRows()));
  return createMemo(() => {
    const query = options.query().trim();
    if (!options.isEnabled() || query === "") {
      return new Set<string>();
    }
    return new Set(index()(query));
  });
}

export {
  createRowMatcher,
  toSearchableText,
  type SearchIndex,
  type SearchProvider,
  type SearchRow,
};
