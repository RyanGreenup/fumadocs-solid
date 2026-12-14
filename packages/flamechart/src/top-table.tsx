import type { ColumnDef, SortingState } from "@ryangreenup/datatable";
import type { JSX } from "@solidjs/web";

import { Datatable } from "@ryangreenup/datatable";
import { Show, createMemo } from "solid-js";

import type { CellContext } from "./top-table-cells";
import type { TopTableRow } from "./top-table-rows";

import { anchoredSearch } from "./label-search";
import {
  ActionsCell,
  DiffCell,
  PercentCell,
  SymbolCell,
} from "./top-table-cells";
import { buildTopTableRows } from "./top-table-rows";

interface TopTableProps extends CellContext {
  /** Called with the column and direction, as in `self_desc`. */
  onSort: ((sort: string) => void) | undefined;
}

type Column = ColumnDef<TopTableRow>;

const ROW_HEIGHT = 30;
const NUMBER_WIDTH = "6.5rem";

const actionsColumn = (context: CellContext): Column => ({
  cell: (info) => <ActionsCell row={info.row.original} state={context.state} />,
  enableSorting: false,
  // The column holds buttons only, so name it for screen readers
  header: () => <span class="sr-only">Actions</span>,
  id: "actions",
  meta: { cssWidth: "3.5rem" },
});

const symbolColumn = (context: CellContext): Column => ({
  accessorKey: "label",
  cell: (info) => <SymbolCell row={info.row.original} {...context} />,
  header: "Symbol",
});

const percentColumn = (
  context: CellContext,
  column: {
    header: string;
    key: "self" | "total" | "totalRight";
    percent: (row: TopTableRow) => number;
  },
): Column => ({
  accessorKey: column.key,
  cell: (info) => (
    <PercentCell
      percent={column.percent(info.row.original)}
      row={info.row.original}
      state={context.state}
      value={info.row.original[column.key]}
    />
  ),
  header: column.header,
  meta: { cssWidth: NUMBER_WIDTH },
  sortDescFirst: true,
});

const profileColumns = (context: CellContext): Column[] => [
  actionsColumn(context),
  symbolColumn(context),
  percentColumn(context, {
    header: "Self",
    key: "self",
    percent: (row) => row.selfPercent,
  }),
  percentColumn(context, {
    header: "Total",
    key: "total",
    percent: (row) => row.totalPercent,
  }),
];

const diffColumns = (context: CellContext): Column[] => [
  actionsColumn(context),
  symbolColumn(context),
  percentColumn(context, {
    header: "Baseline",
    key: "total",
    percent: (row) => row.totalPercent,
  }),
  percentColumn(context, {
    header: "Comparison",
    key: "totalRight",
    percent: (row) => row.comparisonPercent,
  }),
  {
    accessorKey: "diff",
    cell: (info) => <DiffCell row={info.row.original} state={context.state} />,
    header: "Diff",
    meta: { cssWidth: NUMBER_WIDTH },
    sortDescFirst: true,
  },
];

const SELF_DESCENDING: SortingState = [{ desc: true, id: "self" }];
const DIFF_DESCENDING: SortingState = [{ desc: true, id: "diff" }];

/**
 * The top table: every symbol of the profile with its values summed over
 * the whole profile, or the symbols that match the search. It starts sorted
 * by self value, or by the size of the change for a diff.
 *
 * @param props - The flame graph state and the symbol click handler.
 * @returns The table.
 */
const TopTable = (props: TopTableProps): JSX.Element => {
  const isDiff = createMemo(() => props.state.data().isDiffFlamegraph());
  const rows = createMemo(() =>
    buildTopTableRows(props.state.data(), props.state.matchedLabels()),
  );
  const context: CellContext = {
    isLight: () => props.isLight(),
    onSymbolClick: (symbol) => {
      props.onSymbolClick(symbol);
    },
    get state() {
      return props.state;
    },
  };
  const columns = createMemo(() =>
    isDiff() ? diffColumns(context) : profileColumns(context),
  );
  return (
    <section class="min-w-0 flex-1" data-slot="flamegraph-table">
      <Show
        fallback={
          <p class="p-6 text-center text-fd-muted-foreground">
            No symbols match the search.
          </p>
        }
        when={rows().length > 0}
      >
        {/* Remount when the profile turns into a diff, so the table picks
            up that profile's default sort */}
        <Show keyed when={isDiff() ? "diff" : "profile"}>
          {(_kind) => (
            <Datatable
              columns={columns()}
              data={rows()}
              enableColumnFilters={false}
              enableDownload={false}
              enableGlobalFilter={false}
              enableKeyboardNavigation={false}
              estimateSize={() => ROW_HEIGHT}
              getRowClassName={(row) =>
                props.state.search() === anchoredSearch(row.label)
                  ? "bg-fd-primary/10"
                  : undefined
              }
              height="min(50rem, 80vh)"
              initialSorting={isDiff() ? DIFF_DESCENDING : SELF_DESCENDING}
              onSortingChange={(sorting) => {
                const [sort] = sorting;
                if (sort !== undefined) {
                  props.onSort?.(`${sort.id}_${sort.desc ? "desc" : "asc"}`);
                }
              }}
            />
          )}
        </Show>
      </Show>
    </section>
  );
};

export { TopTable };
