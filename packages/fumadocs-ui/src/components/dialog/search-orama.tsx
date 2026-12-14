import type { SortedResult } from "fumadocs-core/search";
import type { OramaCloudOptions } from "fumadocs-core/search/client";
import type { OramaIndex } from "fumadocs-core/search/orama-cloud";

import { type PresetOptions, SearchPreset } from "./search-preset";

export interface OramaSearchDialogProps extends PresetOptions {
  client: OramaCloudOptions["client"];
  searchOptions?: OramaCloudOptions["params"];
  index?: OramaCloudOptions["index"];
  showOrama?: boolean;
}

async function searchOrama(
  { client, index, params, tag }: OramaCloudOptions,
  query: string,
): Promise<SortedResult[]> {
  const items: SortedResult[] = [];
  if (index === "crawler") {
    const result = await client.search({
      datasources: [],
      ...params,
      term: query,
      where: {
        category: tag ? { eq: tag[0].toUpperCase() + tag.slice(1) } : undefined,
        ...params?.where,
      },
      limit: 10,
    });
    for (const { id, document } of result?.hits ?? []) {
      items.push(
        { id, type: "page", content: document.title, url: document.path },
        {
          id: `page${id}`,
          type: "text",
          content: document.content,
          url: document.path,
        },
      );
    }
    return items;
  }

  const result = await client.search({
    datasources: [],
    properties: ["title", "section", "content"],
    ...params,
    term: query,
    limit: 20,
    where: { ...(tag !== undefined && { tag }), ...params?.where },
    groupBy: { properties: ["page_id"], max_results: 7, ...params?.groupBy },
  });
  for (const group of result?.groups ?? []) {
    let first = true;
    for (const hit of group.result) {
      const doc: OramaIndex = hit.document;
      if (first) {
        first = false;
        items.push({
          id: doc.page_id,
          type: "page",
          content: doc.title,
          breadcrumbs: doc.breadcrumbs,
          url: doc.url,
        });
        if (items.length === 80) return items;
      }
      items.push({
        id: doc.id,
        type: doc.content === doc.section ? "heading" : "text",
        content: doc.content,
        url: doc.section_id ? `${doc.url}#${doc.section_id}` : doc.url,
        table: doc.table,
      });
      if (items.length === 80) return items;
    }
  }
  return items;
}

export default function OramaSearchDialog(props: OramaSearchDialogProps) {
  return (
    <SearchPreset
      options={props}
      client={(tag) => {
        const options = {
          client: props.client,
          index: props.index,
          params: props.searchOptions,
          tag,
        };
        return (query) => searchOrama(options, query);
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
