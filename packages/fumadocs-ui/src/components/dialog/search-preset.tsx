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

export interface PresetOptions extends SharedProps {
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

export function SearchPreset(props: {
  options: PresetOptions;
  client: (tag?: string) => Search;
  delayMs?: number;
  label?: JSX.Element;
}) {
  const [tag, setTag] = createSignal(() => props.options.defaultTag);
  const [query, setQuery] = createSignal("");
  const request = createMemo<SearchRequest | undefined>(() => {
    const value = query();
    if (!value) return;
    return {
      query: value,
      run: props.client(tag()),
      delay: props.delayMs ?? 100,
    };
  });
  const [result, setResult] = createSignal<{
    request: SearchRequest;
    data?: SearchResult;
    error?: Error;
  }>();

  createEffect(request, (current) => {
    if (!current) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      try {
        const records = await current.run(current.query, signal);
        if (signal.aborted) return;
        setResult({
          request: current,
          data: { query: current.query, items: parseResults(records) },
        });
      } catch (error) {
        if (signal.aborted) return;
        setResult((last) => ({
          request: current,
          data: last?.data,
          error: error instanceof Error ? error : new Error(String(error)),
        }));
      }
    }, current.delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  });

  const defaultItems = createMemo<SortedResult[] | null>(() => {
    const links = props.options.links;
    return links?.length
      ? links.map(([name, url]) => ({
          type: "page",
          id: name,
          content: name,
          url,
        }))
      : null;
  });

  return (
    <SearchDialog
      open={props.options.open}
      onOpenChange={props.options.onOpenChange}
      dialogController={props.options.dialogController}
      search={query()}
      onSearchChange={(value) => {
        setQuery(value);
        if (!value) setResult(undefined);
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
          <Show when={props.options.tags?.length} fallback={props.label}>
            <TagsList
              tag={tag()}
              onTagChange={setTag}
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
          {props.options.footer}
        </SearchDialogFooter>
      </SearchDialogContent>
    </SearchDialog>
  );
}
