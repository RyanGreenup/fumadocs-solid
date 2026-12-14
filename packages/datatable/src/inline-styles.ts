import type { JSX } from "@solidjs/web";

import type { ColWidthStyle } from "./column-width";

/*
 * Structural inline styles.
 *
 * Only the layout that virtualization depends on lives here: the scroll
 * container, the grid and flex skeleton of the table, absolute row
 * positioning and text truncation. Colours, spacing, type and borders come
 * from design system classes in the components.
 *
 * Inline styles win over classes, so nothing that a consumer could want to
 * restyle belongs in this file.
 */

interface VirtualPosition {
  size: number;
  start: number;
}

/**
 * Scroll container that the virtualizer measures. Scroll anchoring is off
 * because the virtualizer owns the scroll position.
 */
const scrollContainerStyle: JSX.CSSProperties = {
  flex: "1",
  "min-height": "0",
  overflow: "auto",
  "overflow-anchor": "none",
  position: "relative",
};

/** The table is a grid so that thead and tbody size independently. */
const tableStyle: JSX.CSSProperties = {
  display: "grid",
  width: "max(100%, max-content)",
};

const theadStyle: JSX.CSSProperties = {
  display: "grid",
};

const headerRowStyle: JSX.CSSProperties = {
  display: "flex",
  width: "100%",
};

/** Inner wrapper of a header cell: the sort button and the filter trigger. */
const headerCellInnerStyle: JSX.CSSProperties = {
  "align-items": "center",
  display: "flex",
  overflow: "hidden",
  width: "100%",
};

/** The sort button fills the header cell and truncates its label. */
const sortButtonStyle: JSX.CSSProperties = {
  flex: "1 1 0",
  "min-width": "0",
};

/** Truncating span for header and cell content. */
const truncateStyle: JSX.CSSProperties = {
  overflow: "hidden",
  "text-overflow": "ellipsis",
  "white-space": "nowrap",
};

/**
 * Style of the root element.
 * @param height - A CSS height; the root is as tall as its content without it.
 * @returns A flex column, so the scroll container can absorb the height.
 */
function rootStyle(height: string | undefined): JSX.CSSProperties {
  return {
    display: "flex",
    "flex-direction": "column",
    height: height ?? "auto",
  };
}

/**
 * Style of a header cell.
 * @param width - The flex and min-width from the column width engine.
 * @returns The inline style.
 */
function thStyle(width: ColWidthStyle): JSX.CSSProperties {
  return {
    display: "flex",
    flex: width.flex,
    "min-width": width["min-width"],
    overflow: "hidden",
  };
}

/**
 * Style of the table body.
 * @param totalSize - The height in px of all rows, rendered or not.
 * @returns A positioning context of that height for the rows.
 */
function tbodyStyle(totalSize: number): JSX.CSSProperties {
  return {
    display: "grid",
    height: `${totalSize}px`,
    position: "relative",
  };
}

/**
 * Style of a virtualized row.
 * @param item - The offset and size that the virtualizer gives the row.
 * @returns Absolute positioning at the virtual offset.
 */
function bodyRowStyle(item: VirtualPosition): JSX.CSSProperties {
  return {
    display: "flex",
    height: `${item.size}px`,
    position: "absolute",
    transform: `translateY(${item.start}px)`,
    width: "100%",
  };
}

/**
 * Style of a body cell.
 * @param width - The flex and min-width from the column width engine.
 * @returns The inline style.
 */
function tdStyle(width: ColWidthStyle): JSX.CSSProperties {
  return {
    "align-items": "center",
    display: "flex",
    flex: width.flex,
    "min-width": width["min-width"],
    overflow: "hidden",
    "text-overflow": "ellipsis",
    "white-space": "nowrap",
  };
}

export {
  bodyRowStyle,
  headerCellInnerStyle,
  headerRowStyle,
  rootStyle,
  scrollContainerStyle,
  sortButtonStyle,
  tableStyle,
  tbodyStyle,
  tdStyle,
  theadStyle,
  thStyle,
  truncateStyle,
};
