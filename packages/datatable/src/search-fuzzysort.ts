import fuzzysort from "fuzzysort";

import type { SearchProvider } from "./search";

interface FuzzysortSearchOptions {
  /**
   * The lowest score that counts as a match, from 0 (anything) to 1 (exact).
   * Defaults to 0.5.
   */
  threshold?: number;
}

const DEFAULT_THRESHOLD = 0.5;

/**
 * Create the fuzzysort search provider.
 *
 * fuzzysort matches the letters of the query in order, as a file finder in
 * a code editor does. It is fast on large tables but does not accept a
 * wrong or swapped letter.
 * @param options - The match threshold.
 * @returns The provider for the `searchProvider` prop.
 */
function fuzzysortSearch(options: FuzzysortSearchOptions = {}): SearchProvider {
  return (rows) => {
    const targets = rows.map((row) => ({
      prepared: fuzzysort.prepare(row.text),
      rowId: row.rowId,
    }));
    return (query) =>
      fuzzysort
        .go(query, targets, {
          key: "prepared",
          // Show every match; the default stops at 10.
          limit: 0,
          threshold: options.threshold ?? DEFAULT_THRESHOLD,
        })
        .map((result) => result.obj.rowId);
  };
}

export { fuzzysortSearch, type FuzzysortSearchOptions };
