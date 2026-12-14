import type { JSX } from "@solidjs/web";
import type {
  Atoms,
  RowData,
  Table,
  TableFeatures,
  TableOptions,
} from "@tanstack/table-core";

import { constructTable } from "@tanstack/table-core";
import { createEffect, getOwner, merge, onCleanup, untrack } from "solid-js";

import { FlexRender } from "./flex-render";
import { solidReactivity } from "./reactivity";

interface SubscribeProps<TFeatures extends TableFeatures> {
  children: (atoms: Atoms<TFeatures>) => JSX.Element;
}

type SolidTable<TFeatures extends TableFeatures, TData extends RowData> = Table<
  TFeatures,
  TData
> & {
  FlexRender: typeof FlexRender;
  /** Passes the table atoms to its child. Read the atoms in JSX instead. */
  Subscribe: (props: SubscribeProps<TFeatures>) => JSX.Element;
};

// Merges as Solid merges props: the result reads its sources' getters live
function mergeOptions<TFeatures extends TableFeatures, TData extends RowData>(
  base: object,
  overrides: object,
): TableOptions<TFeatures, TData> {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- TypeScript cannot resolve Solid's `Merge` type while TFeatures is generic. Each caller passes table options, and one of the two is complete.
  const merged = merge(base, overrides) as TableOptions<TFeatures, TData>;
  return merged;
}

/**
 * Stands in for `@tanstack/solid-table` until it supports Solid 2. Option
 * getters and table state are tracked where they are read.
 */
function createTable<TFeatures extends TableFeatures, TData extends RowData>(
  tableOptions: TableOptions<TFeatures, TData>,
): SolidTable<TFeatures, TData> {
  const reactivity = solidReactivity(getOwner());
  const liveOptions = mergeOptions<TFeatures, TData>(tableOptions, {
    features: {
      coreReactivityFeature: reactivity,
      ...tableOptions.features,
    },
  });

  // Construction reads options and state once; that must not subscribe the caller
  const core = untrack(() =>
    constructTable(
      mergeOptions<TFeatures, TData>(
        { mergeOptions: mergeOptions<TFeatures, TData> },
        liveOptions,
      ),
    ),
  );
  const table: SolidTable<TFeatures, TData> = Object.assign(core, {
    FlexRender,
    Subscribe: (props: SubscribeProps<TFeatures>) =>
      untrack(() => props.children(core.atoms)),
  });

  // Table-core snapshots the options it is given. This swaps the snapshot for
  // the live options and copies the controlled state to the base atoms.
  const applyLiveOptions = (): void => {
    untrack(() => {
      table.setOptions((snapshot) =>
        mergeOptions<TFeatures, TData>(snapshot, liveOptions),
      );
    });
  };
  applyLiveOptions();

  const readControlledState = (): unknown[] =>
    Object.values(tableOptions.state ?? {});
  createEffect(readControlledState, applyLiveOptions, { defer: true });
  onCleanup(() => reactivity.unmount?.());

  return table;
}

export * from "@tanstack/table-core";
export { FlexRender, flexRender } from "./flex-render";
export type { FlexRenderProps } from "./flex-render";
export { createTable };
export type { SolidTable };
