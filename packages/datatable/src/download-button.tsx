import type { JSX } from "@solidjs/web";

import DownloadIcon from "@lucide/solid/icons/download";

import type { CsvRow } from "./csv";
import type { ColumnDef, RowData } from "./features";

import { buildCsv, downloadCsv } from "./csv";
import { Button } from "./ui/button";

interface DownloadButtonProps<T extends RowData> {
  columns: ColumnDef<T>[];
  filename: string;
  rows: () => readonly CsvRow[];
}

/** Downloads the rows on screen, filtered and sorted, as a CSV file. */
function DownloadButton<T extends RowData>(
  props: DownloadButtonProps<T>,
): JSX.Element {
  return (
    <Button
      data-slot="datatable-download"
      size="sm"
      variant="outline"
      onClick={() => {
        downloadCsv(buildCsv(props.rows(), props.columns), props.filename);
      }}
    >
      <DownloadIcon aria-hidden="true" />
      CSV
    </Button>
  );
}

export { DownloadButton };
