# @rs/ui-flamechart

A flame graph for Solid 2. The bars are drawn on a canvas by `FlameChart` from
`@rs/ui-echarts`; everything around them is built from sibling packages of this
workspace. It follows the behaviour of Grafana's `grafana-flamegraph` package.

```tsx
import { Flamegraph, foldedToFrame } from "@rs/ui-flamechart";

const profile = foldedToFrame({
  baseline: "main;handle;query 5\nmain;handle;render 3\nmain;gc 2",
  unit: "ns",
});

<Flamegraph data={profile} />;
```

## What it does

- **Flame graph.** A bar per call, as wide as its share of the view. A click on
  a bar opens a menu: focus the bar, copy its symbol, or show the symbol's
  sandwich view. Hovering shows the bar's values.
- **Top table.** Every symbol with its self and total value as a percent of the
  profile, sorted by self value. A click on a symbol highlights it in the graph;
  a second click removes the highlight. Each row has a button to search for the
  symbol and one to show its sandwich view.
- **Search.** A term is a case-insensitive regular expression. When it matches
  nothing, it is matched fuzzily. Commas separate terms. Bars that do not match
  are muted and the table is filtered.
- **Sandwich view.** The callers of one symbol above it and its callees below,
  merged over every place the symbol appears.
- **Groups.** A parent and its only child are drawn as one row when the child
  has more than 99% of the parent's value. Groups can be expanded one at a time
  or all at once, or turned off.
- **Diff profiles.** When the profile has a comparison side, each bar is colored
  by how its share changed, and the table shows both shares and the change. A
  symbol that is gone reads `removed`, and one that is new reads `new`.

## Data

`data` is a `FlameFrame`: a nested set in plain columns, with the rows in
depth-first order.

| Column                    | Holds                                           |
| ------------------------- | ----------------------------------------------- |
| `label`                   | The symbol of each row                          |
| `level`                   | The depth of each row                           |
| `value`                   | The value of the row and its descendants        |
| `self`                    | The value of the row alone                      |
| `valueRight`, `selfRight` | The comparison side. Both, or neither           |
| `unit`                    | `ns`, `bytes` or `short` (a count, the default) |

In a diff profile `value` and `self` hold the baseline. `foldedToFrame` builds a
frame from folded stacks: one stack per line, frames joined by `;`, then a space
and the value. `FoldedStacksDialog` is a dialog that takes pasted stacks and
hands back the frame.

## Props

| Prop                         | Use                                            |
| ---------------------------- | ---------------------------------------------- |
| `data`                       | The profile                                    |
| `extraHeaderElements`        | Elements at the start of the header            |
| `getExtraContextMenuButtons` | More entries for the menu of a bar             |
| `showFlameGraphOnly`         | No header, no table and no menu                |
| `vertical`                   | Stack the table above the graph at any width   |
| `stickyHeader`               | Keep the header in view while the page scrolls |
| `disableCollapsing`          | Never group a parent with its only child       |
| `onTableSymbolClick`         | A symbol of the table was clicked              |
| `onViewSelected`             | The view changed: `table`, `flame` or `both`   |
| `onTextAlignSelected`        | The text alignment changed                     |
| `onTableSort`                | The table was sorted, as in `self_desc`        |

Below 800 pixels the table and the graph are stacked.

## Styling

There is no stylesheet to import. The parts use Tailwind classes over the tokens
of `@rs/design-system`, so the consuming app must let Tailwind scan this
package. Themes find the parts by `data-slot`: `flamegraph`,
`flamegraph-header`, `flamegraph-body`, `flamegraph-table`, `flamegraph-pane`,
`flamegraph-toolbar`, `flamegraph-metadata`, `flamegraph-legend`,
`flamegraph-callers`, `flamegraph-callees`, `flamegraph-menu`,
`flamegraph-tooltip` and `flamegraph-symbol`.

The bar colors are data colors, not theme colors: they come from the package,
value or diff scale. The gap between bars and the muted bars follow the
`--background` and `--muted` tokens.

## Not yet

Grafana's Call Tree view, its split view with two panes, enum label fields and
units beyond time, bytes and counts.

## Layout

```text
src/
  index.ts                    The whole public surface.
  flamegraph.tsx              The root: header, table and pane.
  create-flamegraph-state.ts  State shared by every pane: search, view, sandwich.
  create-pane-state.ts        State of one pane: zoom, colors, groups.
  flamegraph-header.tsx       Search, reset and the view switch.
  flamegraph-pane.tsx         The trees of one pane.
  flamegraph-toolbar.tsx      The controls of one pane.
  group-controls.tsx          Expand all, collapse all, group similar.
  color-scheme-select.tsx     The color scheme and its legend.
  flamegraph-metadata.tsx     What the pane shows, as pills.
  flamegraph-menu.tsx         The menu of a bar.
  flamegraph-tooltip.tsx      The tooltip of a bar.
  top-table.tsx               The table of symbols.
  top-table-cells.tsx         Its cells.
  top-table-rows.ts           Its rows, summed from the profile.
  label-search.ts             Regex and fuzzy search over symbols.
  folded-stacks-dialog.tsx    The dialog that takes pasted stacks.
  types.ts                    Props and shared types.
tests/
  flamegraph.test.tsx         The component, in Chromium.
  label-search.test.ts        Search terms.
  top-table-rows.test.ts      Row sums, shares and diffs.
```
