import type { JSX } from "@solidjs/web";
import type { SearchResultTable } from "fumadocs-core/search/client";

import { CircleAlert } from "@lucide/solid";
import { Show, dynamicComponent, For } from "solid-js";

import { toJsx } from "@/hast";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import type { SearchItemType } from "./context";

import { useSearch } from "./context";
import { Highlight } from "./highlight";
import { tableRenderOptions } from "./markdown";

type ItemRenderer = (props: {
  item: SearchItemType;
  table?: SearchResultTable;
  onClick: () => void;
}) => JSX.Element;

interface TableProps {
  table: SearchResultTable;
  Item: ItemRenderer;
  onSelect: (item: SearchItemType) => void;
}

/** The message for a search without results. */
function NoResults(): JSX.Element {
  return (
    <output class="block py-12 text-center text-sm text-fd-muted-foreground">
      {t("No results found")}
    </output>
  );
}

/** Keeps `--fd-animated-height` equal to the height of the element's children. */
function followHeight(element: HTMLElement): () => void {
  const observer = new ResizeObserver(() => {
    let height = 0;
    for (const child of element.children) {
      height += child instanceof HTMLElement ? child.offsetHeight : 0;
    }
    element.style.setProperty("--fd-animated-height", `${height}px`);
  });
  for (const child of element.children) {
    observer.observe(child);
  }
  return () => {
    observer.disconnect();
  };
}

/** The error of a failed search, above any earlier results. */
function SearchStatus(props: { hasItems: boolean }): JSX.Element {
  const search = useSearch();
  return (
    <output
      class={cn(
        "block truncate text-sm not-empty:p-3",
        props.hasItems && "not-empty:border-b",
      )}
    >
      <Show when={search.error}>
        <CircleAlert class="inline size-5 me-2 align-top text-fd-error" />
        <Show when={search.data} fallback={t("Search failed")}>
          {(data) => (
            <>
              Search failed, showing results for{" "}
              <span class="font-medium">{data().query}</span>
            </>
          )}
        </Show>
      </Show>
    </output>
  );
}

/** Results that are rows of the same table. */
function SearchDialogListTable(props: TableProps): JSX.Element {
  const headerId = (): string => `fd-search-table-${props.table.id}`;
  const Item = dynamicComponent(() => props.Item);
  return (
    <div
      role={props.table.header ? "group" : undefined}
      aria-labelledby={props.table.header ? headerId() : undefined}
      class="ms-3 shrink-0 border-s py-2 ps-3.25 pe-2.5"
    >
      <div
        class="grid gap-x-3 overflow-hidden rounded-lg border bg-fd-card text-sm"
        style={{
          "grid-template-columns": `${"fit-content(30%) ".repeat(props.table.columns - 1)}minmax(30%, 1fr)`,
        }}
      >
        <Show when={props.table.header} keyed>
          {(header) => (
            <Highlight
              id={headerId()}
              aria-hidden="true"
              class="col-span-full grid grid-cols-subgrid bg-fd-secondary px-3 py-1 text-xs text-fd-muted-foreground"
            >
              {toJsx(header, tableRenderOptions)}
            </Highlight>
          )}
        </Show>
        <For each={props.table.rows}>
          {(row) => (
            <Item
              item={row}
              table={props.table}
              onClick={() => {
                props.onSelect(row);
              }}
            />
          )}
        </For>
      </div>
    </div>
  );
}

export type { ItemRenderer, TableProps };
export { NoResults, followHeight, SearchStatus, SearchDialogListTable };
