import type { JSX } from "@solidjs/web";
import type {
  Cell,
  CellContext,
  CellData,
  ColumnDefTemplate,
  Header,
  RowData,
  TableFeatures,
} from "@tanstack/table-core";

import { Match, Show, Switch, untrack } from "solid-js";

/** The cell templates of a column definition; row aggregation adds one. */
interface CellTemplates<TContext extends object> {
  aggregatedCell?: ColumnDefTemplate<TContext>;
  cell?: ColumnDefTemplate<TContext>;
}

type Template<TContext> =
  | ((context: TContext) => JSX.Element)
  | JSX.Element
  | undefined;

/**
 * A template function is not a component: most read the context in their
 * body. It runs once, untracked; reads inside the JSX it returns stay reactive.
 */
function flexRender<TContext>(
  template: Template<TContext>,
  context: TContext,
): JSX.Element {
  if (typeof template === "function") {
    return untrack(() => template(context));
  }
  return template;
}

/** Props of {@link FlexRender}: exactly one of `cell`, `header` or `footer`. */
type FlexRenderProps<
  TFeatures extends TableFeatures,
  TData extends RowData,
  TValue extends CellData = CellData,
> =
  | { cell: Cell<TFeatures, TData, TValue>; footer?: never; header?: never }
  | { cell?: never; footer: Header<TFeatures, TData, TValue>; header?: never }
  | { cell?: never; footer?: never; header: Header<TFeatures, TData, TValue> };

/**
 * Reads each column definition once, untracked: a tracked read would rebuild
 * the template, and drop its state, on every change of the table options.
 */
function FlexRender<
  TFeatures extends TableFeatures,
  TData extends RowData,
  TValue extends CellData = CellData,
>(props: FlexRenderProps<TFeatures, TData, TValue>): JSX.Element {
  return (
    <Switch>
      <Match keyed when={props.cell}>
        {(cell) => {
          const templates: CellTemplates<
            CellContext<TFeatures, TData, TValue>
          > = untrack(() => cell.column.columnDef);
          const isAggregated = (): boolean =>
            "getIsAggregated" in cell && cell.getIsAggregated();
          const isPlaceholder = (): boolean =>
            "getIsPlaceholder" in cell && cell.getIsPlaceholder();
          return (
            <Show
              fallback={
                <Show when={!isPlaceholder()}>
                  {flexRender(templates.cell, cell.getContext())}
                </Show>
              }
              when={isAggregated()}
            >
              {flexRender(
                templates.aggregatedCell ?? templates.cell,
                cell.getContext(),
              )}
            </Show>
          );
        }}
      </Match>
      <Match keyed when={props.header}>
        {(header) =>
          untrack(() =>
            flexRender(header.column.columnDef.header, header.getContext()),
          )
        }
      </Match>
      <Match keyed when={props.footer}>
        {(footer) =>
          untrack(() =>
            flexRender(footer.column.columnDef.footer, footer.getContext()),
          )
        }
      </Match>
    </Switch>
  );
}

export { FlexRender, flexRender };
export type { FlexRenderProps };
