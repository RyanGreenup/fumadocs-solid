import type { JSX } from "@solidjs/web";
import type { SortedResult } from "fumadocs-core/search";

import { lazy, Show } from "solid-js";

import { useI18n } from "@/contexts/i18n";

import type { PresetOptions } from "./search-preset";

import { SearchPreset } from "./search-preset";

interface DefaultSearchDialogProps extends PresetOptions {
  /** @deprecated For other clients, see https://fumadocs.dev/docs/search/orama */
  type?: "static";
  api?: string;
  delayMs?: number;
}

function isResults(data: unknown): data is SortedResult[] {
  return (
    Array.isArray(data) &&
    data.every((item) => typeof item === "object" && item !== null)
  );
}

const base =
  (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL ??
  "/";
const defaultApi = `${base.replace(/\/$/u, "")}/api/search`;
const StaticSearchPreset = lazy(() => import("./search-static"));

/** A search dialog that queries the search API of the site. */
function DefaultSearchDialog(props: DefaultSearchDialogProps): JSX.Element {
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
          const { locale } = i18n;
          return async (query, signal) => {
            const url = new URL(api, globalThis.location.origin);
            url.searchParams.set("query", query);
            if (locale !== undefined && locale !== "") {
              url.searchParams.set("locale", locale);
            }
            if (tag !== undefined && tag !== "") {
              url.searchParams.set("tag", tag);
            }
            const cached = cache.get(url.href);
            if (cached) {
              return cached;
            }
            const response = await fetch(url, { signal });
            if (!response.ok) {
              throw new Error(await response.text());
            }
            const items: unknown = await response.json();
            if (!isResults(items)) {
              throw new Error(`Unexpected search response from ${api}`);
            }
            cache.set(url.href, items);
            return items;
          };
        }}
      />
    </Show>
  );
}

export type { DefaultSearchDialogProps };
export default DefaultSearchDialog;
