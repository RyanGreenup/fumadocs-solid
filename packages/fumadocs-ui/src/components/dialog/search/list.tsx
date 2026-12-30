import type { JSX, ComponentProps } from "@solidjs/web";
import type { SearchResultItem } from "fumadocs-core/search/client";

import { CommandList } from "@ui-sdk/solid/command";
import {
  dynamicComponent,
  For,
  Show,
  createMemo,
  onSettled,
  omit,
} from "solid-js";

import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import type { SearchItemType } from "./context";
import type { ItemRenderer, TableProps } from "./list-parts";

import { useSearch } from "./context";
import { SearchDialogListItem } from "./item";
import {
  NoResults,
  followHeight,
  SearchStatus,
  SearchDialogListTable,
} from "./list-parts";

type ListItems = (SearchItemType | SearchResultItem)[];

function SearchResults(props: {
  items: ListItems;
  Item: ItemRenderer;
  Table: (props: TableProps) => JSX.Element;
}): JSX.Element {
  const search = useSearch();
  const Item = dynamicComponent(() => props.Item);
  const Table = dynamicComponent(() => props.Table);
  return (
    <CommandList
      id="fd-search-list"
      aria-label={t("Search")}
      class="flex flex-col"
    >
      <For each={props.items}>
        {(item) => (
          <Show
            when={item.type === "table" ? item : undefined}
            keyed
            fallback={
              item.type !== "table" && (
                <Item
                  item={item}
                  onClick={() => {
                    search.onSelect(item);
                  }}
                />
              )
            }
          >
            {(table) => (
              <Table
                table={table}
                Item={props.Item}
                onSelect={search.onSelect}
              />
            )}
          </Show>
        )}
      </For>
    </CommandList>
  );
}

/** The results of the search, or `defaultItems` before the first one. */
function SearchDialogList(
  props: Omit<ComponentProps<"div">, "children"> & {
    items?: ListItems | null;
    defaultItems?: ListItems | null;
    Empty?: () => JSX.Element;
    Item?: ItemRenderer;
    Table?: (props: TableProps) => JSX.Element;
  },
): JSX.Element {
  const search = useSearch();
  const items = createMemo(
    () =>
      (props.items === undefined
        ? (search.data?.items ?? props.defaultItems)
        : props.items) ?? undefined,
  );
  const Empty = dynamicComponent(() => props.Empty ?? NoResults);
  let element!: HTMLDivElement;
  onSettled(() => followHeight(element));

  const rest = omit(
    props,
    "items",
    "defaultItems",
    "Empty",
    "Item",
    "Table",
    "ref",
  );
  return (
    <div
      {...rest}
      ref={[
        props.ref,
        (el) => {
          element = el;
        },
      ]}
      data-empty={String(!items() && !search.error)}
      class={cn(
        "overflow-hidden h-(--fd-animated-height) transition-[height] [&_::highlight(fd-search)]:text-fd-primary [&_::highlight(fd-search)]:underline",
        props.class,
      )}
    >
      <SearchStatus hasItems={Boolean(items())} />
      <div
        class={cn(
          "w-full flex flex-col overflow-y-auto max-h-[460px] p-1",
          !items() && "hidden",
        )}
      >
        <Show when={items()?.length === 0}>
          <Empty />
        </Show>
        <SearchResults
          items={items() ?? []}
          Item={props.Item ?? SearchDialogListItem}
          Table={props.Table ?? SearchDialogListTable}
        />
      </div>
    </div>
  );
}

export { SearchDialogList };
export { SearchDialogListTable } from "./list-parts";
