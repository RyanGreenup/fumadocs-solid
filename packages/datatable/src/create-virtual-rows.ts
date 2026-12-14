import type { Accessor } from "solid-js";

import { createEffect, createSignal, onCleanup } from "solid-js";

import type { RowData } from "./features";
import type { Virtualizer } from "./tanstack/virtual";
import type { DatatableProps } from "./types";

import { createVirtualizer } from "./tanstack/virtual";
import { whenConnected } from "./when-connected";

interface VirtualRows {
  /** How many rows fit in the viewport; at least 1. */
  pageSize: () => number;
  /** Ref callback for the thead element. */
  setHeaderElement: (element: HTMLElement) => void;
  /** Ref callback for the scroll container. */
  setScrollElement: (element: HTMLDivElement) => void;
  virtualizer: Virtualizer<HTMLDivElement, Element>;
}

const DEFAULT_ROW_HEIGHT = 48;
const DEFAULT_OVERSCAN = 5;

function defaultRowHeight(): number {
  return DEFAULT_ROW_HEIGHT;
}

// Track the height of the sticky header as it wraps or resizes
function createElementHeight(
  element: Accessor<HTMLElement | undefined>,
): Accessor<number> {
  const [height, setHeight] = createSignal(0);
  createEffect(element, (target): (() => void) | undefined => {
    if (target === undefined) {
      return undefined;
    }
    const measure = (): void => {
      setHeight(target.offsetHeight);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(target);
    return () => {
      observer.disconnect();
    };
  });
  return height;
}

/**
 * Create the row virtualizer of a datatable.
 * @param props - The props of the datatable; read reactively.
 * @param rowCount - The number of rows after filtering.
 * @returns The virtualizer and the ref callbacks it measures through.
 */
function createVirtualRows<T extends RowData>(
  props: DatatableProps<T>,
  rowCount: Accessor<number>,
): VirtualRows {
  // Set once the element is in the document: see whenConnected
  const [scrollElement, setScrollElement] = createSignal<HTMLDivElement>();
  const [headerElement, setHeaderElement] = createSignal<HTMLElement>();
  const connection: { stop?: () => void } = {};
  onCleanup(() => {
    connection.stop?.();
  });
  const headerHeight = createElementHeight(headerElement);
  const rowHeight = (): (() => number) =>
    props.estimateSize ?? defaultRowHeight;

  const virtualizer = createVirtualizer<HTMLDivElement, Element>({
    get count() {
      return rowCount();
    },
    get estimateSize() {
      return rowHeight();
    },
    // oxlint-disable-next-line unicorn/no-null -- the virtualizer API takes null for "no element yet"
    getScrollElement: () => scrollElement() ?? null,
    get overscan() {
      return props.overscan ?? DEFAULT_OVERSCAN;
    },
    // Rows sit one header height deeper in the scroll content than the
    // virtualizer knows, and the sticky header hides the same amount at the
    // top of the viewport. The two cancel at the top edge. The bottom edge
    // needs the header height as end padding, or scrollToIndex leaves the
    // target row partly below the fold.
    get scrollPaddingEnd() {
      return headerHeight();
    },
  });

  createEffect(
    () => ({
      align: props.scrollAlign ?? "center",
      behavior: props.scrollBehavior ?? "smooth",
      count: rowCount(),
      index: props.scrollToIndex,
    }),
    (target) => {
      const { index } = target;
      if (index === undefined || index < 0 || index >= target.count) {
        return;
      }
      virtualizer.scrollToIndex(index, {
        align: target.align,
        behavior: target.behavior,
      });
    },
  );

  return {
    pageSize: () => {
      const viewport = scrollElement()?.clientHeight ?? 0;
      return Math.max(1, Math.floor(viewport / rowHeight()()));
    },
    setHeaderElement: (element) => {
      setHeaderElement(element);
    },
    setScrollElement: (element) => {
      connection.stop?.();
      connection.stop = whenConnected(element, () => {
        setScrollElement(element);
      });
    },
    virtualizer,
  };
}

export { createVirtualRows, type VirtualRows };
