import type { JSX } from "@solidjs/web";
import type { SearchResultTable } from "fumadocs-core/search/client";

import { For, omit, Show } from "solid-js";

import type { Components } from "@/hast";

import { cn } from "@/utils/cn";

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
          {([k, v]) => (
            <Show when={typeof v === "string"}>
              <code
                data-highlight-ignore=""
                class="not-prose truncate text-xs text-fd-muted-foreground px-1"
              >
                <span class="text-fd-card-foreground">{k}: </span>
                {v}
              </code>
            </Show>
          )}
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

/** Renders only the children of a tag. */
function Children(props: { children?: JSX.Element }): JSX.Element {
  return <>{props.children}</>;
}

/** One cell of a row, cut off when its text is long. */
function TableCell(props: { children?: JSX.Element }): JSX.Element {
  return (
    <div class="min-w-0 not-last:truncate last:line-clamp-2">
      {/* WebKit cannot paint ::highlight directly in a line-clamped element. */}
      <span>{props.children}</span>
    </div>
  );
}

/** How to render the Markdown of an ordinary result. */
const renderOptions = { components: mdComponents };

/** How to render a table row inside the grid of its table. */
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

/** Renders nothing: the list shows the header of the table once. */
function Nothing(): JSX.Element {
  return false;
}

const rowRenderOptions = {
  components: { ...tableRenderOptions.components, thead: Nothing },
};

/** Table rows are laid out by the list, without their own header. */
function optionsFor(
  table: SearchResultTable | undefined,
): typeof renderOptions | typeof tableRenderOptions {
  if (!table) {
    return renderOptions;
  }
  return table.header ? rowRenderOptions : tableRenderOptions;
}

export { optionsFor, tableRenderOptions };
