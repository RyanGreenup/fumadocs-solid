import type { JSX } from "@solidjs/web";
import type { SortedResult } from "fumadocs-core/search";
import type { SearchResult } from "fumadocs-core/search/client";

import { createEffect, createMemo, createSignal, For, Show } from "solid-js";

import type { SearchLink, SharedProps, TagItem } from "@/contexts/search";

import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogFooter,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
  TagsList,
  TagsListItem,
} from "./search";
import { parseResults } from "./search-results";

interface PresetOptions extends SharedProps {
  links?: SearchLink[];
  footer?: JSX.Element;
  defaultTag?: string;
  tags?: TagItem[];
  allowClear?: boolean;
}

type Search = (query: string, signal: AbortSignal) => Promise<SortedResult[]>;

interface SearchRequest {
  query: string;
  run: Search;
  delay: number;
}

interface SearchOutcome {
  request: SearchRequest;
  data?: SearchResult;
  error?: Error;
}

/** Runs a request after its delay. The returned function cancels it. */
function runRequest(
  request: SearchRequest,
  onSettle: (outcome: SearchOutcome) => void,
): () => void {
  const controller = new AbortController();
  const { signal } = controller;
  const settle = (outcome: Omit<SearchOutcome, "request">): void => {
    if (!signal.aborted) {
      onSettle({ request, ...outcome });
    }
  };
  const run = async (): Promise<void> => {
    try {
      const records = await request.run(request.query, signal);
      const data = signal.aborted
        ? undefined
        : { query: request.query, items: parseResults(records) };
      settle({ data });
    } catch (error) {
      settle({
        error: error instanceof Error ? error : new Error(String(error)),
      });
    }
  };
  const timer = setTimeout(() => {
    run().catch(reportError);
  }, request.delay);
  return () => {
    clearTimeout(timer);
    controller.abort();
  };
}

interface SearchPresetProps {
  options: PresetOptions;
  client: (tag?: string) => Search;
  delayMs?: number;
  label?: JSX.Element;
}

function TagFilter(
  props: SearchPresetProps & {
    tag: string | undefined;
    onTagChange: (tag: string | undefined) => unknown;
  },
): JSX.Element {
  return (
    <Show when={props.options.tags?.length} fallback={props.label}>
      <TagsList
        tag={props.tag}
        onTagChange={(value) => {
          props.onTagChange(value);
        }}
        allowClear={props.options.allowClear}
      >
        <For each={props.options.tags}>
          {(item) => (
            <TagsListItem value={item.value}>{item.name}</TagsListItem>
          )}
        </For>
        {props.label}
      </TagsList>
    </Show>
  );
}

/** The complete search dialog, for a client that searches with an optional tag. */
function SearchPreset(props: SearchPresetProps): JSX.Element {
  const [tag, setTag] = createSignal(() => props.options.defaultTag);
  const [query, setQuery] = createSignal("");
  const request = createMemo<SearchRequest | undefined>(() => {
    const value = query();
    return value
      ? {
          query: value,
          run: props.client(tag()),
          delay: props.delayMs ?? 100,
        }
      : undefined;
  });
  const [result, setResult] = createSignal<SearchOutcome>();

  createEffect(request, (current) =>
    current
      ? runRequest(current, (outcome) => {
          // A failed search keeps showing the last results.
          setResult((last) => ({ data: last?.data, ...outcome }));
        })
      : undefined,
  );

  const defaultItems = createMemo<SortedResult[] | undefined>(() => {
    const { links } = props.options;
    return links && links.length > 0
      ? links.map(([name, url]) => ({
          type: "page",
          id: name,
          content: name,
          url,
        }))
      : undefined;
  });

  return (
    <SearchDialog
      open={props.options.open}
      onOpenChange={props.options.onOpenChange}
      dialogController={props.options.dialogController}
      search={query()}
      onSearchChange={(value) => {
        setQuery(value);
        if (!value) {
          setResult(undefined);
        }
      }}
      isLoading={request() !== result()?.request}
      data={result()?.data}
      error={result()?.error}
    >
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList defaultItems={defaultItems()} />
        <SearchDialogFooter>
          <TagFilter {...props} tag={tag()} onTagChange={setTag} />
          {props.options.footer}
        </SearchDialogFooter>
      </SearchDialogContent>
    </SearchDialog>
  );
}

export type { PresetOptions };
export { SearchPreset };
