import type { ComponentProps, JSX } from "@solidjs/web";
import type { SearchResultTable } from "fumadocs-core/search/client";

import { ChevronRight, Hash } from "@lucide/solid";
import { CommandItem } from "@ui-sdk/solid/command";
import { Show, For, omit } from "solid-js";

import { toJsx } from "@/hast";
import { cn } from "@/utils/cn";

import type { SearchItemType } from "./context";

import { partClass } from "./context";
import { Highlight } from "./highlight";
import { optionsFor } from "./markdown";

type ListItemProps = Omit<
  ComponentProps<typeof CommandItem>,
  "value" | "onClick"
> & {
  onClick?: () => void;
  table?: SearchResultTable;
  renderMarkdown?: (v: string) => JSX.Element;
  item: SearchItemType;
};

function ResultContent(props: ListItemProps): JSX.Element {
  const content = (): JSX.Element => {
    const { item } = props;
    if (item.type === "action") {
      return item.node;
    }
    if (props.renderMarkdown && typeof item.content === "string") {
      return props.renderMarkdown(item.content);
    }
    if (!("hastContent" in item)) {
      return item.content;
    }
    return toJsx(item.hastContent, optionsFor(props.table));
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
                  <Show when={i() > 0}>
                    <ChevronRight class="size-4 rtl:rotate-180" />
                  </Show>
                  {part}
                </>
              )}
            </For>
          </div>
          <Show when={item.type !== "page"}>
            <div
              role="none"
              class="absolute inset-s-3 inset-y-0 w-px bg-fd-border"
            />
          </Show>
          <Show when={item.type === "heading"}>
            <Hash class="absolute inset-s-6 top-2.5 size-4 text-fd-muted-foreground" />
          </Show>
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

/** One result, with its breadcrumbs and highlighted text. */
function SearchDialogListItem(props: ListItemProps): JSX.Element {
  const rest = omit(
    props,
    "item",
    "table",
    "children",
    "renderMarkdown",
    "onClick",
  );
  return (
    <CommandItem
      value={props.item.id}
      onSelect={() => props.onClick?.()}
      {...rest}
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

export { SearchDialogListItem };
