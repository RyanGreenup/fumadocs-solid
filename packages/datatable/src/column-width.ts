/*
 * Column width engine.
 *
 * Derives a flex and min-width pair per column so that all columns take part
 * in flex distribution and the table fills its container. Header text width
 * is measured with a shared offscreen canvas.
 */

interface ColWidthStyle {
  flex: string;
  "min-width": string;
}

interface HeaderControlFlags {
  canFilter?: boolean;
  canSort?: boolean;
}

interface WidthColumnDef {
  header?: unknown;
  meta?: { cssWidth?: string; sizeToHeader?: boolean };
}

interface ColWidthOptions {
  columnDef: WidthColumnDef;
  controls?: HeaderControlFlags;
  /** The TanStack `size` of the column; it is the flex-grow rate. */
  size: number;
}

// Horizontal padding of the sort button
const SORT_BUTTON_PADDING_REM = 1.5;
// Sort icon plus its gap
const SORT_INDICATOR_REM = 1.25;
// Footprint of the filter icon button
const FILTER_BUTTON_REM = 1.5;
const ROOT_FONT_PX = 16;
const TEXT_BUFFER_REM = 1.5;
const QUARTERS = 4;

const shared: { canvas?: HTMLCanvasElement } = {};

/**
 * Measure the minimum column width that shows a header string in full.
 *
 * The result includes 2rem of cell padding and a 0.5rem buffer, and is
 * rounded up to the nearest 0.25rem.
 * @param text - The header text.
 * @returns The width in rem, or 0 when no canvas is available.
 */
function measureHeaderWidthRem(text: string): number {
  if (typeof document === "undefined") {
    return 0;
  }
  shared.canvas ??= document.createElement("canvas");
  const context = shared.canvas.getContext("2d");
  if (context === null) {
    return 0;
  }
  // 12px medium matches the header typography of the component
  context.font = "500 12px ui-sans-serif, system-ui, -apple-system, sans-serif";
  const textRem = context.measureText(text).width / ROOT_FONT_PX;
  return Math.ceil((textRem + TEXT_BUFFER_REM) * QUARTERS) / QUARTERS;
}

function headerControlsRem(controls: HeaderControlFlags): number {
  const sort = controls.canSort === true ? SORT_INDICATOR_REM : 0;
  const filter = controls.canFilter === true ? FILTER_BUTTON_REM : 0;
  return SORT_BUTTON_PADDING_REM + sort + filter;
}

/**
 * Derive the flex and min-width of a column.
 *
 * - `meta.cssWidth` set: the basis is that width; the column grows but does
 *   not shrink below it.
 * - A string header: the basis is the measured header width plus the room
 *   that the sort and filter controls need.
 * - Otherwise: the basis is 0 and the column is fully flexible.
 * @param options - The column definition, its size and its header controls.
 * @returns The inline style values for the header cell and the body cells.
 */
function getColWidthStyle(options: ColWidthOptions): ColWidthStyle {
  const cssWidth = options.columnDef.meta?.cssWidth;
  if (cssWidth !== undefined && cssWidth !== "") {
    return { flex: `${options.size} 0 ${cssWidth}`, "min-width": "0" };
  }
  const { header } = options.columnDef;
  if (typeof header === "string" && header !== "") {
    const width =
      measureHeaderWidthRem(header) + headerControlsRem(options.controls ?? {});
    return {
      flex: `${options.size} 1 ${width}rem`,
      "min-width": `${width}rem`,
    };
  }
  return { flex: `${options.size} 1 0rem`, "min-width": "0" };
}

export {
  getColWidthStyle,
  measureHeaderWidthRem,
  type ColWidthOptions,
  type ColWidthStyle,
  type HeaderControlFlags,
};
