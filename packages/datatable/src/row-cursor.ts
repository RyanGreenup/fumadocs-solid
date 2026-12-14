import type { Accessor } from "solid-js";

import { createEffect, createSignal } from "solid-js";

import type { Row, RowData } from "./features";
import type { DatatableAction } from "./keyboard";
import type { DatatableProps } from "./types";

import { DEFAULT_DATATABLE_KEYMAP, keyDescriptor } from "./keyboard";

interface Options<T extends RowData> {
  /** How many rows a page key moves. */
  pageSize: () => number;
  props: DatatableProps<T>;
  rows: Accessor<Row<T>[]>;
  /** Bring a row into view without animation. */
  scrollToRow: (index: number) => void;
}

interface RowCursor {
  /** Index of the highlighted row, or -1. */
  currentIndex: Accessor<number>;
  isEnabled: Accessor<boolean>;
  onKeyDown: (event: KeyboardEvent) => void;
  onRowClick: (index: number) => void;
  /** Index of the committed row, or -1. */
  selectedIndex: Accessor<number>;
}

const NONE = -1;

// Sort buttons, filter inputs and the like keep their own keys
const INTERACTIVE = "button, input, a, select, textarea, [contenteditable]";

function isInsideControl(event: KeyboardEvent): boolean {
  return (
    event.target instanceof Element &&
    event.target.closest(INTERACTIVE) !== null
  );
}

interface CursorMoves {
  clear: () => void;
  commit: (index: number) => void;
  moveTo: (index: number) => void;
  pageSize: () => number;
  rowCount: () => number;
}

// What each keymap action does, given the index of the current row
function cursorActions(
  moves: CursorMoves,
): Record<DatatableAction, (current: number) => void> {
  return {
    clear: moves.clear,
    moveDown: (current) => {
      moves.moveTo(current + 1);
    },
    moveFirst: () => {
      moves.moveTo(0);
    },
    moveLast: () => {
      moves.moveTo(moves.rowCount() - 1);
    },
    moveUp: (current) => {
      moves.moveTo(current - 1);
    },
    pageDown: (current) => {
      moves.moveTo(Math.max(current, 0) + moves.pageSize());
    },
    pageUp: (current) => {
      moves.moveTo(current - moves.pageSize());
    },
    select: moves.commit,
  };
}

interface Indices {
  currentIndex: Accessor<number>;
  /** The last index written to each signal. */
  latest: { current: number; selected: number };
  selectedIndex: Accessor<number>;
  setCurrentIndex: (index: number) => void;
  setSelectedIndex: (index: number) => void;
}

/** Create the cursor index and the selection index, both at "no row". */
function createIndices(): Indices {
  const [currentIndex, showCurrentIndex] = createSignal(NONE);
  const [selectedIndex, showSelectedIndex] = createSignal(NONE);
  // The signals show a write on the next flush. The handlers read these
  // copies, so that two keys in one tick each see the move before them.
  const latest = { current: NONE, selected: NONE };
  return {
    currentIndex,
    latest,
    selectedIndex,
    setCurrentIndex: (index) => {
      latest.current = index;
      showCurrentIndex(index);
    },
    setSelectedIndex: (index) => {
      latest.selected = index;
      showSelectedIndex(index);
    },
  };
}

// Sorting or filtering can shrink the row list under the cursor. Keep the
// indices valid; do not let them point past the end.
function keepInRange(
  rowCount: Accessor<number>,
  indices: Pick<Indices, "latest" | "setCurrentIndex" | "setSelectedIndex">,
): void {
  createEffect(rowCount, (count) => {
    if (indices.latest.current >= count) {
      indices.setCurrentIndex(count - 1);
    }
    if (indices.latest.selected >= count) {
      indices.setSelectedIndex(NONE);
    }
  });
}

/**
 * Create the keyboard cursor and the selection of a datatable.
 *
 * The cursor is the highlighted row that the arrow keys move. The selection
 * is the row that Enter, Space or a click commits.
 * @param options - The props of the datatable, its rows and scroll helpers.
 * @returns The cursor state and the handlers for the table and its rows.
 */
function createRowCursor<T extends RowData>(options: Options<T>): RowCursor {
  const {
    currentIndex,
    latest,
    selectedIndex,
    setCurrentIndex,
    setSelectedIndex,
  } = createIndices();
  const isEnabled = (): boolean =>
    options.props.enableKeyboardNavigation !== false;

  const commit = (index: number): void => {
    const row = options.rows()[index];
    if (row === undefined) {
      return;
    }
    setSelectedIndex(index);
    options.props.onRowSelect?.(row.original, index);
  };

  const moveTo = (index: number): void => {
    const count = options.rows().length;
    if (count === 0) {
      return;
    }
    const next = Math.min(Math.max(index, 0), count - 1);
    setCurrentIndex(next);
    options.scrollToRow(next);
    options.props.onCurrentRowChange?.(options.rows()[next]?.original, next);
    if (options.props.selectionFollowsCurrent === true) {
      commit(next);
    }
  };

  const actions = cursorActions({
    clear: () => {
      setCurrentIndex(NONE);
      options.props.onCurrentRowChange?.(undefined, NONE);
    },
    commit,
    moveTo,
    pageSize: options.pageSize,
    rowCount: () => options.rows().length,
  });

  keepInRange(() => options.rows().length, {
    latest,
    setCurrentIndex,
    setSelectedIndex,
  });

  return {
    currentIndex,
    isEnabled,
    onKeyDown: (event) => {
      if (!isEnabled() || event.defaultPrevented || isInsideControl(event)) {
        return;
      }
      const keymap = options.props.keymap ?? DEFAULT_DATATABLE_KEYMAP;
      const action = keymap[keyDescriptor(event)];
      if (action === undefined) {
        return;
      }
      event.preventDefault();
      actions[action](latest.current);
    },
    onRowClick: (index) => {
      if (!isEnabled()) {
        return;
      }
      moveTo(index);
      // Follow mode already commits inside moveTo
      if (options.props.selectionFollowsCurrent !== true) {
        commit(index);
      }
    },
    selectedIndex,
  };
}

export { createRowCursor, type RowCursor };
