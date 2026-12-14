import type { ColumnDef, RowData } from "./features";

import { isPrimitive } from "./primitive";

/** The part of a TanStack row that the CSV export reads. */
interface CsvRow {
  getValue: (columnId: string) => unknown;
}

interface ExportColumn {
  header: string;
  id: string;
}

const NEEDS_QUOTES = /[",\n\r]/u;

// Text of a cell value: empty for null and undefined, ISO for a date, JSON
// for any other object
function cellText(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (isPrimitive(value)) {
    return String(value);
  }
  // A function or a symbol has no useful text
  return typeof value === "object" ? JSON.stringify(value) : "";
}

/**
 * Format one value as a CSV field.
 * @param value - The cell value; null and undefined become an empty field.
 * @returns The text, quoted when it holds a comma, a quote or a line break.
 */
function escapeCsvField(value: unknown): string {
  const text = cellText(value);
  if (NEEDS_QUOTES.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

function columnId<T extends RowData>(column: ColumnDef<T>): string | undefined {
  if (column.id !== undefined && column.id !== "") {
    return column.id;
  }
  const accessorKey: unknown =
    "accessorKey" in column ? column.accessorKey : undefined;
  // TanStack derives the row model id the same way
  return typeof accessorKey === "string"
    ? accessorKey.replaceAll(".", "_")
    : undefined;
}

function exportColumns<T extends RowData>(
  columns: readonly ColumnDef<T>[],
): ExportColumn[] {
  return columns.flatMap((column) => {
    const id = columnId(column);
    if (id === undefined) {
      return [];
    }
    return [
      { header: typeof column.header === "string" ? column.header : id, id },
    ];
  });
}

/**
 * Serialize rows to CSV text with a header line and CRLF line ends.
 *
 * Only columns with an `id` or a string `accessorKey` take part. A column
 * whose header is not a string uses its id as the header.
 * @param rows - The rows to write, usually the filtered and sorted row model.
 * @param columns - The column definitions of the table.
 * @returns The CSV text.
 */
function buildCsv<T extends RowData>(
  rows: readonly CsvRow[],
  columns: readonly ColumnDef<T>[],
): string {
  const exportable = exportColumns(columns);
  const header = exportable
    .map((entry) => escapeCsvField(entry.header))
    .join(",");
  const lines = rows.map((row) =>
    exportable.map((entry) => escapeCsvField(row.getValue(entry.id))).join(","),
  );
  return [header, ...lines].join("\r\n");
}

/**
 * Start a browser download of CSV text.
 * @param csv - The CSV text.
 * @param filename - The name the browser gives the file.
 */
function downloadCsv(csv: string, filename: string): void {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export { buildCsv, downloadCsv, escapeCsvField, type CsvRow };
