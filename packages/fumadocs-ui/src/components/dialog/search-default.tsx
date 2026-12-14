import type { SortedResult } from "fumadocs-core/search";

import { lazy, Show } from "solid-js";

import { useI18n } from "@/contexts/i18n";

import { type PresetOptions, SearchPreset } from "./search-preset";

export interface DefaultSearchDialogProps extends PresetOptions {
  /** @deprecated For other clients, see https://fumadocs.dev/docs/search/orama */
  type?: "static";
  api?: string;
  delayMs?: number;
}

const base =
  (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL ??
  "/";
const defaultApi = `${base.replace(/\/$/, "")}/api/search`;
const StaticSearchPreset = lazy(() => import("./search-static"));

export default function DefaultSearchDialog(props: DefaultSearchDialogProps) {
  const i18n = useI18n();
  const cache = new Map<string, SortedResult[]>();
  return (
    <Show
      when={props.type !== "static"}
      fallback={
        <StaticSearchPreset
          options={props}
          api={props.api ?? defaultApi}
          locale={i18n.locale}
        />
      }
    >
      <SearchPreset
        options={props}
        delayMs={props.delayMs}
        client={(tag) => {
          const api = props.api ?? defaultApi;
          const locale = i18n.locale;
          return async (query, signal) => {
            const url = new URL(api, window.location.origin);
            url.searchParams.set("query", query);
            if (locale) url.searchParams.set("locale", locale);
            if (tag) url.searchParams.set("tag", tag);
            const cached = cache.get(url.href);
            if (cached) return cached;
            const response = await fetch(url, { signal });
            if (!response.ok) throw new Error(await response.text());
            const items: SortedResult[] = await response.json();
            cache.set(url.href, items);
            return items;
          };
        }}
      />
    </Show>
  );
}
