import type {
  ColumnDef,
  DatatableColumnMeta,
  DatatableProps,
} from "@ryangreenup/datatable";
import type { JSX } from "@solidjs/web";

import { render } from "@solidjs/web";
import { createSignal, omit, onSettled, Show } from "solid-js";

import { cn } from "../lib/cn";

type Row = Record<string, unknown>;

export type DataTableProps = Omit<
  DatatableProps<Row>,
  "class" | "columns" | "height"
> & {
  class?: string;
  /**
   * The columns, in order. A string is a field of the rows and gets a column
   * with a header and a filter picked from its values. Leave it out to show
   * every field of the rows.
   */
  columns?: (ColumnDef<Row> | string)[];
  /** The height of the table, in pixels or as a CSS length. Defaults to 24rem. */
  height?: number | string;
};

// A string column filters from a checklist while it has this many values or fewer.
const CHECKLIST_LIMIT = 24;
// Denser than the package's 48px rows, to sit in running text.
const ROW_HEIGHT = 36;
// The rows read to find the fields when `columns` is left out.
const SAMPLE_ROWS = 50;

function titleCase(key: string): string {
  return key
    .replace(/[_-]+/gu, " ")
    .replace(/(?<lower>[a-z])(?<upper>[A-Z])/gu, "$<lower> $<upper>")
    .replace(/^\w/u, (letter) => letter.toUpperCase());
}

function filterFor(rows: readonly Row[], key: string): DatatableColumnMeta {
  const values = rows
    .map((row) => row[key])
    .filter((value) => value !== null && value !== undefined);
  if (values.length > 0 && values.every((value) => typeof value === "number")) {
    return { filterVariant: "range" };
  }
  return new Set(values).size <= CHECKLIST_LIMIT
    ? { filterVariant: "checklist" }
    : { filterVariant: "text" };
}

function inferColumn(rows: readonly Row[], key: string): ColumnDef<Row> {
  return {
    accessorKey: key,
    header: titleCase(key),
    meta: filterFor(rows, key),
  };
}

/** The columns of a table, from its `columns` prop or from the fields of its rows. */
export function resolveColumns(
  rows: readonly Row[],
  columns: DataTableProps["columns"],
): ColumnDef<Row>[] {
  const keys = columns ?? [
    ...new Set(rows.slice(0, SAMPLE_ROWS).flatMap((row) => Object.keys(row))),
  ];
  return keys.map((column) =>
    typeof column === "string" ? inferColumn(rows, column) : column,
  );
}

/**
 * A searchable, sortable, filterable table of rows, for MDX.
 *
 * The table measures the page to render only the rows in view, so the server
 * renders a box of its height and the table is loaded and drawn into it after
 * hydration.
 */
export function DataTable(props: DataTableProps): JSX.Element {
  let host!: HTMLDivElement;
  const [ready, setReady] = createSignal(false);
  const rest = omit(props, "class", "columns", "height");

  onSettled(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    void import("@ryangreenup/datatable").then(({ Datatable }) => {
      if (cancelled || !host.isConnected) return;
      setReady(true);
      dispose = render(
        () => (
          <Datatable
            estimateSize={() => ROW_HEIGHT}
            {...rest}
            columns={resolveColumns(props.data, props.columns)}
            height="100%"
          />
        ),
        host,
      );
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  });

  return (
    <div
      class={cn("fd-datatable not-prose relative my-6", props.class)}
      style={{
        height:
          typeof props.height === "number"
            ? `${props.height}px`
            : (props.height ?? "24rem"),
      }}
    >
      <Show when={!ready()}>
        <div
          class="absolute inset-0 animate-pulse rounded-xl border bg-fd-card"
          aria-hidden="true"
        />
      </Show>
      <div ref={host} class="size-full" />
    </div>
  );
}

export const datatableComponents = { DataTable };
