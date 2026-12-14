import type { SortedResult } from "fumadocs-core/search";
import type { ExportedData } from "fumadocs-core/search/server";

import {
  type AnyZBSearch,
  type TypedDocument,
  create,
  getByID,
  load,
  search,
} from "zbsearch";

import type { DefaultSearchDialogProps } from "./search-default";

import { SearchPreset } from "./search-preset";

interface Index {
  type: "simple" | "advanced";
  db: AnyZBSearch;
}

interface Database {
  locales: Map<string, Index>;
  filterLocale: boolean;
}

const cache = new Map<string, Promise<Database>>();

async function loadDatabase(api: string): Promise<Database> {
  const response = await fetch(api);
  if (!response.ok)
    throw new Error(`Failed to load the search index from ${api}`);
  const data: ExportedData = await response.json();
  const locales = new Map<string, Index>();
  const entries = data.type === "i18n" ? data.data : { "": data };
  for (const [locale, index] of Object.entries(entries)) {
    // Loading the exported snapshot supplies the index schema.
    const db = create({ schema: { _: "string" } });
    load(db, index);
    locales.set(locale, { type: index.type, db });
  }
  return { locales, filterLocale: data.type !== "i18n" && data.i18n === true };
}

async function searchStatic(
  api: string,
  term: string,
  locale?: string,
  tag?: string,
): Promise<SortedResult[]> {
  let pending = cache.get(api);
  if (!pending) {
    pending = loadDatabase(api).catch((error) => {
      cache.delete(api);
      throw error;
    });
    cache.set(api, pending);
  }
  const { locales, filterLocale } = await pending;
  const index = locales.get(locale ?? "") ?? locales.values().next().value;
  if (!index) return [];
  const { db } = index;
  const where = filterLocale && locale ? { locale: { eq: locale } } : {};
  if (index.type === "simple") {
    const result = await search<
      AnyZBSearch,
      { title: string; url: string; breadcrumbs?: string[] }
    >(db, {
      term,
      where,
      tolerance: 1,
      boost: { title: 2 },
    });
    return result.hits.map(({ document }) => ({
      type: "page",
      id: document.url,
      url: document.url,
      breadcrumbs: document.breadcrumbs,
      content: document.title,
    }));
  }

  type Record = TypedDocument<AnyZBSearch> & SortedResult;
  const limit = 60;
  const result = await search<AnyZBSearch, Record>(db, {
    term,
    limit,
    mode: "fulltext",
    properties: ["content"],
    where: tag ? { ...where, tags: { containsAll: [tag] } } : where,
    groupBy: { properties: ["page_id"], maxResult: 8 },
  });
  const items: SortedResult[] = [];
  for (const group of result.groups ?? []) {
    if (items.length === limit) break;
    const id = String(group.values[0]);
    const page = getByID<AnyZBSearch, Record>(db, id);
    if (!page) continue;
    items.push({
      id,
      type: "page",
      content: page.content,
      breadcrumbs: page.breadcrumbs,
      url: page.url,
    });
    for (const { document } of group.result) {
      if (items.length === limit) break;
      if (document.type !== "page") items.push(document);
    }
  }
  return items;
}

export default function StaticSearchPreset(props: {
  options: DefaultSearchDialogProps;
  api: string;
  locale?: string;
}) {
  return (
    <SearchPreset
      options={props.options}
      delayMs={props.options.delayMs}
      client={(tag) => {
        const { api, locale } = props;
        return (query) => searchStatic(api, query, locale, tag);
      }}
    />
  );
}
