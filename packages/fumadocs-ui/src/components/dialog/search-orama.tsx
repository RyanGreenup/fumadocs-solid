import type { JSX } from "@solidjs/web";
import type { SortedResult } from "fumadocs-core/search";
import type { OramaCloudOptions } from "fumadocs-core/search/client";
import type { OramaIndex } from "fumadocs-core/search/orama-cloud";

import type { PresetOptions } from "./search-preset";

import { SearchPreset } from "./search-preset";
import { sectionUrl } from "./section-url";

interface OramaSearchDialogProps extends PresetOptions {
  client: OramaCloudOptions["client"];
  searchOptions?: OramaCloudOptions["params"];
  index?: OramaCloudOptions["index"];
  showOrama?: boolean;
}

interface CrawlerHit {
  id: string;
  document: { title: string; content: string; path: string };
}

/** The part of Orama Cloud's client that this dialog calls. */
interface OramaRequest {
  client: {
    search: (query: object) => Promise<
      | {
          hits?: CrawlerHit[];
          groups?: { result: { document: OramaIndex }[] }[];
        }
      | null
      | undefined
    >;
  };
  searchOptions?: { where?: object; groupBy?: object };
}

/** The most results to list, counting the page entries. */
const MAX_RESULTS = 80;

async function searchCrawler(
  { client, searchOptions }: OramaRequest,
  term: string,
  tag: string | undefined,
): Promise<SortedResult[]> {
  const category =
    tag === undefined || tag === ""
      ? undefined
      : { eq: tag[0].toUpperCase() + tag.slice(1) };
  const result = await client.search({
    datasources: [],
    ...searchOptions,
    term,
    where: { category, ...searchOptions?.where },
    limit: 10,
  });
  return (result?.hits ?? []).flatMap(({ id, document }): SortedResult[] => [
    { id, type: "page", content: document.title, url: document.path },
    {
      id: `page${id}`,
      type: "text",
      content: document.content,
      url: document.path,
    },
  ]);
}

function toResults(docs: OramaIndex[]): SortedResult[] {
  return docs.flatMap((doc, index): SortedResult[] => {
    const result: SortedResult = {
      id: doc.id,
      type: doc.content === doc.section ? "heading" : "text",
      content: doc.content,
      url: sectionUrl(doc),
      table: doc.table,
    };
    if (index > 0) {
      return [result];
    }
    const page: SortedResult = {
      id: doc.page_id,
      type: "page",
      content: doc.title,
      breadcrumbs: doc.breadcrumbs,
      url: doc.url,
    };
    return [page, result];
  });
}

async function searchDocs(
  { client, searchOptions }: OramaRequest,
  term: string,
  tag: string | undefined,
): Promise<SortedResult[]> {
  const result = await client.search({
    datasources: [],
    properties: ["title", "section", "content"],
    ...searchOptions,
    term,
    limit: 20,
    where: { ...(tag !== undefined && { tag }), ...searchOptions?.where },
    groupBy: {
      properties: ["page_id"],
      max_results: 7,
      ...searchOptions?.groupBy,
    },
  });
  return (result?.groups ?? [])
    .flatMap((group) => toResults(group.result.map((hit) => hit.document)))
    .slice(0, MAX_RESULTS);
}

/** A search dialog that queries Orama Cloud. */
function OramaSearchDialog(props: OramaSearchDialogProps): JSX.Element {
  return (
    <SearchPreset
      options={props}
      client={(tag) => {
        const run = props.index === "crawler" ? searchCrawler : searchDocs;
        return (query) => run(props, query, tag);
      }}
      label={
        props.showOrama !== false && (
          <a
            href="https://orama.com"
            rel="noreferrer noopener"
            class="ms-auto text-xs text-fd-muted-foreground"
          >
            Search powered by Orama
          </a>
        )
      }
    />
  );
}

export type { OramaSearchDialogProps };
export default OramaSearchDialog;
