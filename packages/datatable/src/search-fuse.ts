import type { IFuseOptions } from "fuse.js";

import Fuse from "fuse.js";

import type { SearchProvider, SearchRow } from "./search";

type FuseSearchOptions = Omit<IFuseOptions<SearchRow>, "keys">;

const DEFAULT_OPTIONS: FuseSearchOptions = {
  ignoreLocation: true,
  threshold: 0.4,
};

/**
 * Create the fuse.js search provider. It is the default of the datatable.
 *
 * fuse.js scores by edit distance, so it accepts typing mistakes.
 * @param options - fuse.js options, merged over the defaults
 *   (`threshold: 0.4`, `ignoreLocation: true`).
 * @returns The provider for the `searchProvider` prop.
 */
function fuseSearch(options: FuseSearchOptions = {}): SearchProvider {
  return (rows) => {
    const fuse = new Fuse(rows, {
      ...DEFAULT_OPTIONS,
      ...options,
      keys: ["text"],
    });
    return (query) => fuse.search(query).map((result) => result.item.rowId);
  };
}

export { fuseSearch, type FuseSearchOptions };
