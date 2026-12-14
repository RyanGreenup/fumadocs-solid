import type { SortedResult } from "fumadocs-core/search";
import type { BaseIndex } from "fumadocs-core/search/algolia";
import type { AlgoliaOptions } from "fumadocs-core/search/client";

import { useI18n } from "@/contexts/i18n";

import { type PresetOptions, SearchPreset } from "./search-preset";

export interface AlgoliaSearchDialogProps extends PresetOptions {
  searchOptions: AlgoliaOptions;
  showAlgolia?: boolean;
}

async function searchAlgolia(
  { client, indexName, tag, locale, onSearch }: AlgoliaOptions,
  query: string,
): Promise<SortedResult[]> {
  if (!query.trim()) return [];
  const filters = [];
  if (tag) filters.push(`tag:${JSON.stringify(tag)}`);
  if (locale) filters.push(`locale:${JSON.stringify(locale)}`);
  const response = onSearch
    ? await onSearch(query, tag, locale)
    : await client.searchForHits({
        requests: [
          {
            type: "default",
            indexName,
            query,
            distinct: 5,
            hitsPerPage: 10,
            filters: filters.length ? filters.join(" AND ") : undefined,
          },
        ],
      });
  const hits: BaseIndex[] = response.results[0].hits;
  const pages = new Set<string>();
  const items: SortedResult[] = [];
  for (const hit of hits) {
    if (!pages.has(hit.url)) {
      pages.add(hit.url);
      items.push({
        id: hit.url,
        type: "page",
        breadcrumbs: hit.breadcrumbs,
        url: hit.url,
        content: hit.title,
      });
    }
    items.push({
      id: hit.objectID,
      type: hit.content === hit.section ? "heading" : "text",
      url: hit.section_id ? `${hit.url}#${hit.section_id}` : hit.url,
      content: hit.content,
      table: hit.table,
    });
  }
  return items;
}

export default function AlgoliaSearchDialog(props: AlgoliaSearchDialogProps) {
  const i18n = useI18n();
  return (
    <SearchPreset
      options={props}
      client={(tag) => {
        const options = { tag, locale: i18n.locale, ...props.searchOptions };
        return (query) => searchAlgolia(options, query);
      }}
      label={
        props.showAlgolia && (
          <a
            href="https://algolia.com"
            rel="noreferrer noopener"
            class="ms-auto text-xs text-fd-muted-foreground"
          >
            Search powered by Algolia
          </a>
        )
      }
    />
  );
}
