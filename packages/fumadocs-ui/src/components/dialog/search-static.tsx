import type { JSX } from "@solidjs/web";
import type { SortedResult } from "fumadocs-core/search";
import type { ExportedData } from "fumadocs-core/search/server";
import type { AnyZBSearch, TypedDocument } from "zbsearch";

import { create, getByID, load, search } from "zbsearch";

import type { DefaultSearchDialogProps } from "./search-default";

import { SearchPreset } from "./search-preset";

interface Database {
  type: ExportedData["type"];
  db: AnyZBSearch;
  filterLocale: boolean;
}

const cache = new Map<string, Promise<Database>>();

function isExportedData(data: unknown): data is ExportedData {
  return typeof data === "object" && data !== null && "type" in data;
}

async function loadDatabase(api: string): Promise<Database> {
  const response = await fetch(api);
  if (!response.ok) {
    throw new Error(`Failed to load the search index from ${api}`);
  }
  const data: unknown = await response.json();
  if (!isExportedData(data)) {
    throw new Error(`Unexpected search index from ${api}`);
  }
  // Loading the exported snapshot supplies the index schema.
  const db = create({ schema: { _: "string" } });
  load(db, data);
  return { type: data.type, db, filterLocale: data.i18n === true };
}

/** Loads each database once. A failed load can be tried again. */
async function openDatabase(api: string): Promise<Database> {
  const pending = cache.get(api) ?? loadDatabase(api);
  cache.set(api, pending);
  try {
    return await pending;
  } catch (error) {
    if (cache.get(api) === pending) {
      cache.delete(api);
    }
    throw error;
  }
}

interface StaticQuery {
  term: string;
  where: object;
  tag: string | undefined;
}

async function searchPages(
  db: AnyZBSearch,
  { term, where }: StaticQuery,
): Promise<SortedResult[]> {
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

type StoredResult = TypedDocument<AnyZBSearch> & SortedResult;

/** The most results to list, counting the page entries. */
const LIMIT = 60;

async function searchContent(
  db: AnyZBSearch,
  { term, where, tag }: StaticQuery,
): Promise<SortedResult[]> {
  const result = await search<AnyZBSearch, StoredResult>(db, {
    term,
    limit: LIMIT,
    mode: "fulltext",
    properties: ["content"],
    where:
      tag === undefined || tag === ""
        ? where
        : { ...where, tags: { containsAll: [tag] } },
    groupBy: { properties: ["page_id"], maxResult: 8 },
  });
  return (result.groups ?? [])
    .flatMap((group): SortedResult[] => {
      const [id] = group.values;
      const page =
        typeof id === "string"
          ? getByID<AnyZBSearch, StoredResult>(db, id)
          : undefined;
      if (typeof id !== "string" || !page) {
        return [];
      }
      const found: SortedResult[] = [
        {
          id,
          type: "page",
          content: page.content,
          breadcrumbs: page.breadcrumbs,
          url: page.url,
        },
      ];
      const passages = group.result
        .map(({ document }) => document)
        .filter((document) => document.type !== "page");
      found.push(...passages);
      return found;
    })
    .slice(0, LIMIT);
}

async function searchStatic(
  { api, locale, tag }: { api: string; locale?: string; tag?: string },
  term: string,
): Promise<SortedResult[]> {
  const { type, db, filterLocale } = await openDatabase(api);
  const where =
    filterLocale && locale !== undefined && locale !== ""
      ? { locale: { eq: locale } }
      : {};
  const run = type === "simple" ? searchPages : searchContent;
  return run(db, { term, where, tag });
}

/** The search dialog for an index that the browser downloads and searches. */
export default function StaticSearchPreset(props: {
  options: DefaultSearchDialogProps;
  api: string;
  locale?: string;
}): JSX.Element {
  return (
    <SearchPreset
      options={props.options}
      delayMs={props.options.delayMs}
      client={(tag) => {
        const { api, locale } = props;
        return (query) => searchStatic({ api, locale, tag }, query);
      }}
    />
  );
}
