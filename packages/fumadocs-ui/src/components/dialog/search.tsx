import type { ComponentProps, JSX } from "@solidjs/web";
import type { SortedResult } from "fumadocs-core/search";
import type {
  SearchResult,
  SearchResultItem,
  SearchResultRecord,
  SearchResultTable,
} from "fumadocs-core/search/client";

import { ChevronRight, CircleAlert, Hash, SearchIcon } from "@lucide/solid";
import {
  Command,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ui-sdk/solid/command";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/solid/dialog";
import { useShortcut } from "@ui-sdk/solid/shortcuts";
import { Toggle, ToggleGroup } from "@ui-sdk/solid/toggle";
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  dynamicComponent,
  For,
  omit,
  onSettled,
  Show,
  useContext,
} from "solid-js";

import type { SharedProps } from "@/contexts/search";

import { buttonVariants } from "@/components/ui/button";
import { useRouter } from "@/framework";
import { type Components, toJsx } from "@/hast";
import { cn } from "@/utils/cn";
import { mergeRefs } from "@/utils/merge-refs";
import { t } from "@/utils/t";

export type { SharedProps };

export type SearchItemType =
  | ((SortedResult<JSX.Element> | SearchResultRecord) & { external?: boolean })
  | {
      id: string;
      type: "action";
      node: JSX.Element;
      onSelect: () => void;
    };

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

export interface SearchDialogProps extends SharedProps {
  search: string;
  onSearchChange: (v: string) => void;
  onSelect?: (item: SearchItemType) => void;
  isLoading?: boolean;
  /** The last successful search, shown by `<SearchDialogList />`. */
  data?: SearchResult;
  /** The last search error, shown above the results. */
  error?: Error;
  children: JSX.Element;
}

const RootContext = createContext<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  search: string;
  onSearchChange: (v: string) => void;
  onSelect: (item: SearchItemType) => void;
  isLoading: boolean;
  data?: SearchResult;
  error?: Error;
  query: string;
}>();

const TagsListContext = createContext<{
  value?: string;
  onValueChange: (value: string | undefined) => void;
  allowClear: boolean;
}>();

const mdComponents = {
  mark: (props) => (
    <span class="text-fd-primary underline">{props.children}</span>
  ),
  a: (props) => <span>{props.children}</span>,
  p: (props) => <p class="min-w-0">{props.children}</p>,
  custom(props) {
    return (
      <span class="inline-flex max-w-full items-center border p-0.5 rounded-md bg-fd-card text-fd-card-foreground divide-x divide-fd-border">
        <code
          data-highlight-ignore=""
          class="not-prose rounded-sm px-0.5 me-1 bg-fd-primary font-medium text-xs text-fd-primary-foreground border-none"
        >
          {props.tagName}
        </code>
        <For each={Object.entries(omit(props, "tagName", "children", "node"))}>
          {([k, v]) =>
            typeof v === "string" && (
              <code
                data-highlight-ignore=""
                class="not-prose truncate text-xs text-fd-muted-foreground px-1"
              >
                <span class="text-fd-card-foreground">{k}: </span>
                {v}
              </code>
            )
          }
        </For>
        <Show when={props.children}>
          {(children) => <span class="ps-1">{children()}</span>}
        </Show>
      </span>
    );
  },
  pre: (props) => (
    <pre
      class={cn(
        "not-prose flex flex-col border rounded-md my-0.5 p-2 bg-fd-secondary text-fd-secondary-foreground max-h-20 overflow-hidden *:mask-[linear-gradient(to_bottom,white,white_30px,transparent_80px)]",
        props.class,
      )}
    >
      {props.children}
    </pre>
  ),
} satisfies Partial<Components>;

function Children(props: { children?: JSX.Element }) {
  return <>{props.children}</>;
}

function TableCell(props: { children?: JSX.Element }) {
  return (
    <div class="min-w-0 not-last:truncate last:line-clamp-2">
      {/* WebKit cannot paint ::highlight directly in a line-clamped element. */}
      <span>{props.children}</span>
    </div>
  );
}

const renderOptions = { components: mdComponents };
const tableRenderOptions = {
  components: {
    ...mdComponents,
    table: Children,
    thead: Children,
    tbody: Children,
    tr: Children,
    th: TableCell,
    td: TableCell,
  },
};
const rowRenderOptions = {
  components: { ...tableRenderOptions.components, thead: () => null },
};

function Highlight(props: ComponentProps<"div">) {
  const search = useSearch();
  let element!: HTMLDivElement;
  createEffect(
    () => search.query,
    (query) => {
      if (!query.trim() || typeof window.Highlight === "undefined") return;
      const regex = new RegExp(
        query
          .trim()
          .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
          .replace(/\s+/g, "|"),
        "gi",
      );
      let highlight = CSS.highlights.get("fd-search");
      if (!highlight)
        CSS.highlights.set("fd-search", (highlight = new window.Highlight()));
      const walker = document.createTreeWalker(
        element,
        NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
        (node) => {
          if (!(node instanceof Element)) return NodeFilter.FILTER_ACCEPT;
          return node.hasAttribute("data-highlight-ignore")
            ? NodeFilter.FILTER_REJECT
            : NodeFilter.FILTER_SKIP;
        },
      );
      const ranges: StaticRange[] = [];
      while (walker.nextNode()) {
        const node = walker.currentNode;
        for (const match of node.textContent!.matchAll(regex)) {
          const range = new StaticRange({
            startContainer: node,
            endContainer: node,
            startOffset: match.index,
            endOffset: match.index + match[0].length,
          });
          highlight.add(range);
          ranges.push(range);
        }
      }
      return () => {
        for (const range of ranges) highlight.delete(range);
      };
    },
  );
  return <div {...props} ref={element} />;
}

export function SearchDialog(props: SearchDialogProps) {
  const router = useRouter();
  const context = {
    get open() {
      return props.open;
    },
    get search() {
      return props.search;
    },
    get isLoading() {
      return props.isLoading ?? false;
    },
    get data() {
      return props.data;
    },
    get error() {
      return props.error;
    },
    get query() {
      return props.data?.query ?? props.search;
    },
    onOpenChange: (value: boolean) => props.onOpenChange(value),
    onSearchChange: (value: string) => props.onSearchChange(value),
    onSelect(item: SearchItemType) {
      if (item.type === "action") item.onSelect();
      else if (item.external) window.open(item.url, "_blank")?.focus();
      else router.push(item.url);
      props.onOpenChange(false);
      props.onSelect?.(item);
    },
  };
  return (
    <Dialog
      open={props.open}
      onOpenChange={context.onOpenChange}
      controller={props.dialogController}
    >
      <RootContext value={context}>{props.children}</RootContext>
    </Dialog>
  );
}

export function SearchDialogHeader(props: ComponentProps<"div">) {
  return (
    <div
      {...props}
      class={cn("flex flex-row items-center gap-2 p-3", props.class)}
    />
  );
}

function partClass<T>(
  value: JSX.ClassValue | ((state: T) => JSX.ClassValue),
  state: T,
) {
  return typeof value === "function" ? value(state) : value;
}

export function SearchDialogInput(props: ComponentProps<typeof CommandInput>) {
  return (
    <CommandInput
      data-fd-search-dialog-input=""
      aria-label={t("Search")}
      placeholder={t("Search")}
      {...props}
      class={(state) =>
        cn(
          "w-0 flex-1 bg-transparent text-lg placeholder:text-fd-muted-foreground focus-visible:outline-hidden",
          partClass(props.class, state),
        )
      }
    />
  );
}

export function SearchDialogClose(
  props: Omit<ComponentProps<typeof DialogClose>, "children"> & {
    children?: JSX.Element;
  },
) {
  return (
    <DialogClose
      {...omit(props, "children")}
      class={(state) =>
        cn(
          buttonVariants({
            variant: "outline",
            size: "sm",
            class: "font-mono text-fd-muted-foreground",
          }),
          partClass(props.class, state),
        )
      }
    >
      {props.children ?? "ESC"}
      <span class="sr-only">{t("Close Search", { note: "aria-label" })}</span>
    </DialogClose>
  );
}

export function SearchDialogFooter(props: ComponentProps<"div">) {
  return (
    <div
      {...props}
      class={cn("bg-fd-secondary/50 p-3 empty:hidden", props.class)}
    />
  );
}

export function SearchDialogOverlay(
  props: ComponentProps<typeof DialogBackdrop>,
) {
  return (
    <DialogBackdrop
      {...props}
      class={(state) =>
        cn(
          "fixed inset-0 z-50 backdrop-blur-xs bg-fd-overlay data-open:animate-fd-fade-in data-closed:animate-fd-fade-out",
          partClass(props.class, state),
        )
      }
    />
  );
}

export function SearchDialogContent(
  props: Omit<ComponentProps<typeof DialogContent>, "children"> & {
    children?: JSX.Element;
    onKeyDownCapture?: (event: KeyboardEvent) => void;
  },
) {
  const [returnFocus, setReturnFocus] = createSignal<HTMLElement | "none">(
    "none",
  );
  function onFocusIn(this: HTMLElement, event: FocusEvent) {
    const from = event.relatedTarget;
    if (from instanceof Node && this.contains(from)) return;
    setReturnFocus(from instanceof HTMLElement ? from : "none");
  }
  return (
    <DialogContent
      // opened by the hotkey from <body>, close without moving focus onto the page
      finalFocus={returnFocus()}
      {...omit(props, "children", "onKeyDownCapture", "ref")}
      // the content mounts on open, so listen from its ref
      ref={(el) => {
        el.addEventListener("focusin", onFocusIn);
        mergeRefs<HTMLDivElement>(props.ref)(el);
      }}
      class={(state) =>
        cn(
          "fixed m-0 p-0 left-1/2 top-4 md:top-[max(--spacing(4),calc(50%-250px))] z-50 w-[calc(100%-1rem)] max-w-screen-sm -translate-x-1/2 rounded-xl border bg-fd-popover text-fd-popover-foreground shadow-2xl overflow-hidden data-closed:animate-fd-dialog-out data-open:animate-fd-dialog-in focus-visible:outline-hidden",
          partClass(props.class, state),
        )
      }
    >
      <DialogTitle class="sr-only">{t("Search")}</DialogTitle>
      <SearchCommand onKeyDownCapture={props.onKeyDownCapture}>
        {props.children}
      </SearchCommand>
    </DialogContent>
  );
}

function SearchCommand(props: {
  children?: JSX.Element;
  onKeyDownCapture?: (event: KeyboardEvent) => void;
}) {
  let element!: HTMLDivElement;
  const search = useSearch();
  // Command normally uses the first Escape to clear the query.
  function onKeyDown(event: KeyboardEvent) {
    props.onKeyDownCapture?.(event);
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing)
      return;
    event.preventDefault();
    event.stopPropagation();
    search.onOpenChange(false);
  }
  onSettled(() => {
    element.addEventListener("keydown", onKeyDown, true);
    return () => element.removeEventListener("keydown", onKeyDown, true);
  });

  // Alt+J/K move through the results like Down/Up, without leaving the home row.
  function arrow(key: "ArrowDown" | "ArrowUp") {
    element
      .querySelector("input")
      ?.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
      );
  }
  const layer = { layer: () => element, allowInInput: true, repeat: true };
  useShortcut("alt+j", () => arrow("ArrowDown"), {
    ...layer,
    description: "Search: next result",
  });
  useShortcut("alt+k", () => arrow("ArrowUp"), {
    ...layer,
    description: "Search: previous result",
  });

  return (
    <Command
      ref={(el) => {
        element = el;
      }}
      filter={false}
      autoHighlight
      query={search.search}
      onQueryChange={search.onSearchChange}
      status={search.isLoading ? "loading" : "idle"}
      class="*:not-first:border-t *:data-[empty=true]:border-t-0"
    >
      {props.children}
    </Command>
  );
}

function NoResults() {
  return (
    <div
      role="status"
      class="py-12 text-center text-sm text-fd-muted-foreground"
    >
      {t("No results found")}
    </div>
  );
}

export function SearchDialogList(
  props: Omit<ComponentProps<"div">, "children"> & {
    items?: (SearchItemType | SearchResultItem)[] | null;
    defaultItems?: (SearchItemType | SearchResultItem)[] | null;
    Empty?: () => JSX.Element;
    Item?: ItemRenderer;
    Table?: (props: TableProps) => JSX.Element;
  },
) {
  const search = useSearch();
  const items = createMemo(() =>
    props.items === undefined
      ? (search.data?.items ?? props.defaultItems ?? null)
      : props.items,
  );
  const Empty = dynamicComponent(() => props.Empty ?? NoResults);
  const Item = dynamicComponent<ItemRenderer>(
    () => props.Item ?? SearchDialogListItem,
  );
  const Table = dynamicComponent(() => props.Table ?? SearchDialogListTable);
  let element!: HTMLDivElement;
  onSettled(() => {
    const observer = new ResizeObserver(() => {
      let height = 0;
      for (const child of element.children)
        height += (child as HTMLElement).offsetHeight;
      element.style.setProperty("--fd-animated-height", `${height}px`);
    });
    for (const child of element.children) observer.observe(child);
    return () => observer.disconnect();
  });

  return (
    <div
      {...omit(props, "items", "defaultItems", "Empty", "Item", "Table", "ref")}
      ref={[
        props.ref,
        (el) => {
          element = el;
        },
      ]}
      data-empty={String(items() === null && !search.error)}
      class={cn(
        "overflow-hidden h-(--fd-animated-height) transition-[height] [&_::highlight(fd-search)]:text-fd-primary [&_::highlight(fd-search)]:underline",
        props.class,
      )}
    >
      <p
        role="status"
        class={cn(
          "truncate text-sm not-empty:p-3",
          items() && "not-empty:border-b",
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
      </p>
      <div
        class={cn(
          "w-full flex flex-col overflow-y-auto max-h-[460px] p-1",
          !items() && "hidden",
        )}
      >
        <Show when={items()?.length === 0}>
          <Empty />
        </Show>
        <CommandList
          id="fd-search-list"
          aria-label={t("Search")}
          class="flex flex-col"
        >
          <For each={items()}>
            {(item) =>
              item.type === "table" ? (
                <Table table={item} Item={Item} onSelect={search.onSelect} />
              ) : (
                <Item item={item} onClick={() => search.onSelect(item)} />
              )
            }
          </For>
        </CommandList>
      </div>
    </div>
  );
}

export function SearchDialogListTable(props: TableProps) {
  const headerId = () => `fd-search-table-${props.table.id}`;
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
              onClick={() => props.onSelect(row)}
            />
          )}
        </For>
      </div>
    </div>
  );
}

type ListItemProps = Omit<
  ComponentProps<typeof CommandItem>,
  "value" | "onClick"
> & {
  onClick?: () => void;
  table?: SearchResultTable;
  renderMarkdown?: (v: string) => JSX.Element;
  item: SearchItemType;
};

function ResultContent(props: ListItemProps) {
  const content = () => {
    const item = props.item;
    if (item.type === "action") return item.node;
    if (props.renderMarkdown && typeof item.content === "string")
      return props.renderMarkdown(item.content);
    if (!("hastContent" in item)) return item.content;
    return toJsx(
      item.hastContent,
      !props.table
        ? renderOptions
        : props.table.header
          ? rowRenderOptions
          : tableRenderOptions,
    );
  };
  return (
    <Show
      when={props.item.type !== "action" && props.item}
      fallback={content()}
      keyed
    >
      {(item) => (
        <Show
          when={!props.table}
          fallback={
            <Highlight
              class={cn(
                "contents",
                !props.table?.header &&
                  "*:first:font-medium *:first:text-fd-primary *:nth-2:text-xs *:not-first:text-fd-muted-foreground",
              )}
            >
              {content()}
            </Highlight>
          }
        >
          <div class="inline-flex items-center text-fd-muted-foreground text-xs empty:hidden">
            <For each={item.breadcrumbs}>
              {(part, i) => (
                <>
                  {i() > 0 && <ChevronRight class="size-4 rtl:rotate-180" />}
                  {part}
                </>
              )}
            </For>
          </div>
          {item.type !== "page" && (
            <div
              role="none"
              class="absolute inset-s-3 inset-y-0 w-px bg-fd-border"
            />
          )}
          {item.type === "heading" && (
            <Hash class="absolute inset-s-6 top-2.5 size-4 text-fd-muted-foreground" />
          )}
          <Highlight
            class={cn(
              "prose prose-sm min-w-0",
              item.type === "text" && "ps-4",
              item.type === "heading" && "ps-8",
              item.type === "page" || item.type === "heading"
                ? "font-medium text-inherit"
                : "text-fd-popover-foreground/80",
            )}
          >
            {content()}
          </Highlight>
        </Show>
      )}
    </Show>
  );
}

export function SearchDialogListItem(props: ListItemProps) {
  return (
    <CommandItem
      value={props.item.id}
      onSelect={() => props.onClick?.()}
      {...omit(props, "item", "table", "children", "renderMarkdown", "onClick")}
      class={(state) =>
        cn(
          "cursor-default",
          props.table
            ? "col-span-full grid grid-cols-subgrid items-baseline px-3 py-1.5 not-first:border-t"
            : "relative shrink-0 px-2.5 py-2 text-sm overflow-hidden rounded-lg",
          "data-highlighted:bg-fd-accent data-highlighted:text-fd-accent-foreground",
          partClass(props.class, state),
        )
      }
    >
      {(state) =>
        (typeof props.children === "function"
          ? props.children(state)
          : props.children) ?? <ResultContent {...props} />
      }
    </CommandItem>
  );
}

export function SearchDialogIcon(props: ComponentProps<typeof SearchIcon>) {
  const search = useSearch();
  return (
    <SearchIcon
      {...props}
      class={cn(
        "size-5 text-fd-muted-foreground",
        search.isLoading && "animate-pulse duration-400",
        props.class,
      )}
    />
  );
}

export interface TagsListProps extends ComponentProps<"div"> {
  tag?: string;
  onTagChange: (tag: string | undefined) => void;
  allowClear?: boolean;
}

export function TagsList(props: TagsListProps) {
  const context = {
    get value() {
      return props.tag;
    },
    get allowClear() {
      return props.allowClear ?? false;
    },
    onValueChange: (value?: string) => props.onTagChange(value),
  };
  return (
    <ToggleGroup
      aria-label={t("Filter search results")}
      {...omit(props, "tag", "onTagChange", "allowClear", "children")}
      style={props.style || undefined}
      class={cn("flex items-center gap-1 flex-wrap", props.class)}
      value={props.tag === undefined ? [] : [props.tag]}
      deselectable={context.allowClear}
      onValueChange={(values) => context.onValueChange(values[0])}
    >
      <TagsListContext value={context}>{props.children}</TagsListContext>
    </ToggleGroup>
  );
}

export function TagsListItem(
  props: ComponentProps<"button"> & { value: string },
) {
  const tags = useTagsList();
  return (
    <Toggle
      {...props}
      style={props.style || undefined}
      disabled={props.disabled === "" || props.disabled}
      data-active={String(props.value === tags.value)}
      class={cn(
        "rounded-md border px-2 py-0.5 text-xs font-medium text-fd-muted-foreground transition-colors",
        props.value === tags.value && "bg-fd-accent text-fd-accent-foreground",
        props.class,
      )}
    />
  );
}

export function useSearch() {
  return useContext(RootContext);
}

export function useTagsList() {
  return useContext(TagsListContext);
}
