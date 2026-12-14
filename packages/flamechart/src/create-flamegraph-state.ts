import type { Accessor } from "solid-js";

import { FlameGraphDataContainer } from "@ryangreenup/echarts";
import { createMemo, createSignal, onCleanup, untrack } from "solid-js";

import type { PaneState } from "./create-pane-state";
import type { BarTarget, FlamegraphProps, PaneView } from "./types";

import { createPaneState } from "./create-pane-state";
import { anchoredSearch, labelSearch } from "./label-search";

/** The state of a flame graph: what every pane shares, and the pane. */
interface FlamegraphState {
  data: Accessor<FlameGraphDataContainer>;
  /** The text in the search box. Runs ahead of `search` while typing. */
  searchText: Accessor<string>;
  /** The search in effect. */
  search: Accessor<string>;
  /** Labels that match the search. Undefined when there is no search. */
  matchedLabels: Accessor<ReadonlySet<string> | undefined>;
  paneView: Accessor<PaneView>;
  /** The symbol whose callers and callees are shown, if any. */
  sandwichItem: Accessor<string | undefined>;
  /** The bar the context menu is open for. */
  menuTarget: Accessor<BarTarget | undefined>;
  isMenuOpen: Accessor<boolean>;
  /** The bar under the pointer. */
  hovered: Accessor<BarTarget | undefined>;
  pane: PaneState;
  /** Whether a search, a focus or a sandwich view is in effect. */
  canReset: Accessor<boolean>;
  /** Takes text from the search box. The search follows after a pause. */
  typeSearch: (text: string) => void;
  /** Sets the search at once. */
  setSearch: (search: string) => void;
  /** Searches for exactly one symbol, or clears that search. */
  toggleSymbolSearch: (label: string) => void;
  setPaneView: (view: PaneView) => void;
  setSandwichItem: (label: string | undefined) => void;
  openMenu: (target: Readonly<BarTarget>) => void;
  closeMenu: () => void;
  setHovered: (target: BarTarget | undefined) => void;
  /** Clears the search, the focus and the sandwich view. */
  reset: () => void;
}

const SEARCH_DEBOUNCE_MS = 250;

interface Sandwich {
  profile: FlameGraphDataContainer;
  symbol: string;
}

interface SearchState {
  searchText: Accessor<string>;
  search: Accessor<string>;
  typeSearch: (text: string) => void;
  setSearch: (search: string) => void;
}

// The search box updates at once; the search it drives waits for a pause
const createSearch = (): SearchState => {
  const [searchText, setSearchText] = createSignal("");
  const [search, setAppliedSearch] = createSignal("");
  const pending: { timer?: ReturnType<typeof setTimeout> } = {};
  onCleanup(() => {
    clearTimeout(pending.timer);
  });
  return {
    search,
    searchText,
    setSearch: (value) => {
      clearTimeout(pending.timer);
      setSearchText(value);
      setAppliedSearch(value);
    },
    typeSearch: (text) => {
      clearTimeout(pending.timer);
      setSearchText(text);
      pending.timer = setTimeout(() => {
        setAppliedSearch(text);
      }, SEARCH_DEBOUNCE_MS);
    },
  };
};

/** Creates the state of a flame graph from its props. */
function createFlamegraphState(
  props: Readonly<FlamegraphProps>,
): FlamegraphState {
  const data = createMemo(() => new FlameGraphDataContainer(props.data));
  const { search, searchText, setSearch, typeSearch } = createSearch();
  const matchedLabels = createMemo(() =>
    search() === ""
      ? undefined
      : labelSearch(search(), data().getUniqueLabels()),
  );
  const [paneView, setPaneView] = createSignal<PaneView>("both");
  // A sandwich view belongs to a profile, so a new profile starts without
  const [sandwich, setSandwich] = createSignal<Sandwich>();
  const sandwichItem = createMemo(() => {
    const current = sandwich();
    return current?.profile === data() ? current.symbol : undefined;
  });
  const setSandwichItem = (symbol: string | undefined): void => {
    setSandwich(
      symbol === undefined ? undefined : { profile: untrack(data), symbol },
    );
  };
  const [menuTarget, setMenuTarget] = createSignal<BarTarget>();
  const [isMenuOpen, setMenuOpen] = createSignal(false);
  const [hovered, setHovered] = createSignal<BarTarget>();
  const pane = createPaneState({
    data,
    isCollapsingDisabled: () => props.disableCollapsing === true,
    sandwichItem,
  });

  return {
    canReset: () =>
      search() !== "" ||
      pane.focused() !== undefined ||
      sandwichItem() !== undefined,
    closeMenu: () => {
      setMenuOpen(false);
    },
    data,
    hovered,
    isMenuOpen,
    matchedLabels,
    menuTarget,
    openMenu: (target) => {
      setHovered(undefined);
      setMenuTarget(target);
      setMenuOpen(true);
    },
    pane,
    paneView,
    reset: () => {
      setSearch("");
      pane.resetFocus();
      setSandwichItem(undefined);
    },
    sandwichItem,
    search,
    searchText,
    setHovered: (target) => {
      setHovered(target);
    },
    setPaneView: (view) => {
      setPaneView(view);
      props.onViewSelected?.(view);
    },
    setSandwichItem,
    setSearch,
    toggleSymbolSearch: (label) => {
      const anchored = anchoredSearch(label);
      if (search() === anchored) {
        setSearch("");
        return;
      }
      setSearch(anchored);
      pane.resetFocus();
    },
    typeSearch,
  };
}

export { createFlamegraphState };
export type { FlamegraphState };
