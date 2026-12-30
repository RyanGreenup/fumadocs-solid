import type { JSX } from "@solidjs/web";
import type { SortedResult } from "fumadocs-core/search";
import type { BaseIndex } from "fumadocs-core/search/algolia";
import type { AlgoliaOptions } from "fumadocs-core/search/client";

import { useI18n } from "@/contexts/i18n";

import type { PresetOptions } from "./search-preset";

import { SearchPreset } from "./search-preset";
import { sectionUrl } from "./section-url";

interface AlgoliaSearchDialogProps extends PresetOptions {
  searchOptions: AlgoliaOptions;
  showAlgolia?: boolean;
}

/** The part of Algolia's search response that results are read from. */
interface HitsResponse {
  results: { hits: BaseIndex[] }[];
}

interface AlgoliaRequest {
  client: { searchForHits: (request: object) => Promise<HitsResponse> };
  indexName: string;
  tag?: string;
  locale?: string;
  onSearch?: (
    query: string,
    tag?: string,
    locale?: string,
  ) => Promise<HitsResponse>;
}

function filtersOf({ tag, locale }: AlgoliaRequest): string | undefined {
  const filters = Object.entries({ tag, locale })
    .filter(([, value]) => value !== undefined && value !== "")
    .map(([name, value]) => `${name}:${JSON.stringify(value)}`);
  return filters.length > 0 ? filters.join(" AND ") : undefined;
}

/** Lists each page once, before the first of its hits. */
function toResults(hits: BaseIndex[]): SortedResult[] {
  const pages = new Set<string>();
  return hits.flatMap((hit) => {
    const isNewPage = !pages.has(hit.url);
    pages.add(hit.url);
    const page: SortedResult = {
      id: hit.url,
      type: "page",
      breadcrumbs: hit.breadcrumbs,
      url: hit.url,
      content: hit.title,
    };
    const result: SortedResult = {
      id: hit.objectID,
      type: hit.content === hit.section ? "heading" : "text",
      url: sectionUrl(hit),
      content: hit.content,
      table: hit.table,
    };
    return isNewPage ? [page, result] : [result];
  });
}

async function searchAlgolia(
  request: AlgoliaRequest,
  query: string,
): Promise<SortedResult[]> {
  if (!query.trim()) {
    return [];
  }
  const { client, indexName, tag, locale, onSearch } = request;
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
            filters: filtersOf(request),
          },
        ],
      });
  return toResults(response.results[0].hits);
}

/** A search dialog that queries an Algolia index. */
function AlgoliaSearchDialog(props: AlgoliaSearchDialogProps): JSX.Element {
  const i18n = useI18n();
  return (
    <SearchPreset
      options={props}
      client={(tag) => {
        const options = { tag, locale: i18n.locale, ...props.searchOptions };
        return (query) => searchAlgolia(options, query);
      }}
      label={
        props.showAlgolia === true && (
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

export type { AlgoliaSearchDialogProps };
export default AlgoliaSearchDialog;
