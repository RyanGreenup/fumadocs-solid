# @ryangreenup/datatable

Virtualized data table for SolidJS on TanStack Table and TanStack Virtual. It
sorts from the column headers, searches all columns with a fuzzy search, filters
each column from a popover, downloads the visible rows as CSV and moves through
rows with the keyboard. Only the rows in view are in the DOM, so it stays fast
with tens of thousands of rows.

```tsx
import type { ColumnDef } from "@ryangreenup/datatable";

import { Datatable } from "@ryangreenup/datatable";

interface Person {
  age: number;
  city: string;
  name: string;
}

const columns: ColumnDef<Person>[] = [
  { accessorKey: "name", header: "Name", meta: { filterVariant: "text" } },
  { accessorKey: "city", header: "City" },
  { accessorKey: "age", header: "Age", meta: { filterVariant: "range" } },
];

<Datatable columns={columns} data={people} height="32rem" />;
```

The table needs a bounded height, or it renders every row. Set `height`, or
bound the root with `class` (for example `min-h-0 flex-1` inside a flex column).

## Styling

The look comes from the fumadocs colour tokens (`bg-fd-card`,
`border-fd-border`, `text-fd-muted-foreground` and so on), so the table follows
the docs theme and its dark mode. There is no stylesheet to import, but the
consuming app must let Tailwind scan this package for class names; the docs app
does this with an `@source` line in `src/styles/app.css`.

The button, input and popover are small local parts in `src/ui`. The popover is
the `@ui-sdk/solid` popover, which the docs already use.

Each part has a `data-slot` (`datatable`, `datatable-toolbar`,
`datatable-search`, `datatable-scroll`, `datatable-table`, `datatable-header`,
`datatable-head`, `datatable-sort`, `datatable-filter-trigger`,
`datatable-filter-content`, `datatable-body`, `datatable-row`, `datatable-cell`,
`datatable-footer`). Rows carry `data-current` (the keyboard cursor),
`data-selected` and `data-index`; header cells carry `data-filtered` and
`aria-sort`. `getRowClassName` adds classes to single rows.

The filter popover is portaled to the document body, so it is not a descendant
of the table root.

## Columns

Columns are TanStack `ColumnDef`s. The package adds these `meta` fields:

| Field                          | Purpose                                                                                                         |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `filterVariant`                | `"checklist"` (default), `"text"` or `"range"`: which filter the popover shows.                                 |
| `rangeDefaultsToFacetedMinMax` | When true (default), a range filter fills its missing bounds from the smallest and largest value in the column. |
| `cssWidth`                     | An exact CSS width. The column grows from it and does not shrink below it.                                      |
| `sizeToHeader`                 | Size the column to its header text.                                                                             |

The TanStack `size` of a column is its flex-grow rate: a column with `size: 300`
takes three times the spare room of one with `size: 100`.

## Search provider

The global search runs through a provider, so the engine can change.

```tsx
import { Datatable, fuseSearch, fuzzysortSearch } from "@ryangreenup/datatable";

// Default: fuse.js. It accepts typing mistakes.
<Datatable columns={columns} data={people} />;

// fuse.js with your own options
const strict = fuseSearch({ threshold: 0.2 });
<Datatable columns={columns} data={people} searchProvider={strict} />;

// fuzzysort: letters in order, fast on large tables
const quick = fuzzysortSearch();
<Datatable columns={columns} data={people} searchProvider={quick} />;
```

A provider is a function. It gets every row once (`{ rowId, text }`, where
`text` is all values of the row in one string) and returns the function that
answers a query with the ids of the matching rows:

```ts
import type { SearchProvider } from "@ryangreenup/datatable";

const exact: SearchProvider = (rows) => (query) =>
  rows
    .filter((row) => row.text.toLowerCase().includes(query.toLowerCase()))
    .map((row) => row.rowId);
```

Create the provider once, outside the component or in a memo. A new function on
each render rebuilds the index each time.

## Keyboard

With `enableKeyboardNavigation` (default) the table is a focusable grid. The
default keymap is: arrow keys, Page Up, Page Down, Home and End move the cursor;
Enter and Space select the row; Escape clears the cursor. Pass `keymap` to
replace it; the keys are descriptors such as `"j"` or `"Ctrl+Shift+A"` and the
values are the names in `DATATABLE_ACTIONS`.

`onCurrentRowChange` follows the cursor and `onRowSelect` the selection. With
`selectionFollowsCurrent`, a row is selected as soon as the cursor reaches it.

## Origin

Vendored from `@rs/ui-datatable` in the component-libraries repository, which
adapted it from the `virtualized-datatable` of the skybus timetable viewer.
Differences from `@rs/ui-datatable`:

- The Solid 2 adapters for TanStack Table and TanStack Virtual
  (`@rs/tanstack-solid`) are inlined under `src/tanstack`.
- The Ark UI button, input, popover and number input are replaced by the parts
  in `src/ui` and a plain numeric input, so the package needs no Ark UI build
  for Solid 2.
- It is styled with the fumadocs tokens, with denser padding.

In the docs, MDX pages use it through the `<DataTable>` component of
`apps/docs-skeleton/my-app/src/components/datatable.tsx`.

## Scripts

- `pnpm run build`: bundle with tsdown
- `pnpm run test`: run the browser tests with Vitest
