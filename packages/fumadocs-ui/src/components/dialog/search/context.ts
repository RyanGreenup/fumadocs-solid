import type { JSX } from "@solidjs/web";
import type { SortedResult } from "fumadocs-core/search";
import type {
  SearchResultRecord,
  SearchResult,
} from "fumadocs-core/search/client";

import { createContext, useContext } from "solid-js";

import type { SharedProps } from "@/contexts/search";

type SearchItemType =
  | ((SortedResult<JSX.Element> | SearchResultRecord) & { external?: boolean })
  | {
      id: string;
      type: "action";
      node: JSX.Element;
      onSelect: () => void;
    };

interface SearchDialogProps extends SharedProps {
  search: string;
  onSearchChange: (v: string) => void;
  onSelect?: (item: SearchItemType) => void;
  isLoading?: boolean;
  /** The last successful search, shown by `<SearchDialogList />`. */
  data?: SearchResult;
  /** The last search error, shown above the results. */
  error?: Error;
  children: JSX.Element;
}

interface SearchState {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  search: string;
  onSearchChange: (v: string) => void;
  onSelect: (item: SearchItemType) => void;
  isLoading: boolean;
  data?: SearchResult;
  error?: Error;
  query: string;
}

const RootContext = createContext<SearchState>();

/** Resolves a class that may depend on the state of a ui-sdk part. */
function partClass<T>(
  value: JSX.ClassValue | ((state: T) => JSX.ClassValue),
  state: T,
): JSX.ClassValue {
  return typeof value === "function" ? value(state) : value;
}

/** Reads the state of the search dialog. */
function useSearch(): SearchState {
  return useContext(RootContext);
}

export type { SearchDialogProps, SearchItemType };
export { RootContext, partClass, useSearch };
