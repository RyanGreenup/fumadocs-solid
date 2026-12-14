import type { SortedResult } from "fumadocs-core/search";
import type {
  SearchResultItem,
  SearchResultTable,
} from "fumadocs-core/search/client";
import type { Root } from "hast";

import { fromDom } from "hast-util-from-dom";
import { micromark } from "micromark";
import { gfmTable, gfmTableHtml } from "micromark-extension-gfm-table";

const markdown = {
  allowDangerousHtml: true,
  extensions: [gfmTable()],
  htmlExtensions: [gfmTableHtml()],
};

// Results can include raw JSX. Render unknown tags as metadata, not active DOM.
const tags: Record<string, true> = {
  a: true,
  b: true,
  blockquote: true,
  br: true,
  code: true,
  del: true,
  em: true,
  h1: true,
  h2: true,
  h3: true,
  h4: true,
  h5: true,
  h6: true,
  hr: true,
  i: true,
  kbd: true,
  li: true,
  mark: true,
  ol: true,
  p: true,
  pre: true,
  s: true,
  span: true,
  strong: true,
  sub: true,
  sup: true,
  table: true,
  tbody: true,
  td: true,
  th: true,
  thead: true,
  tr: true,
  ul: true,
};

function toHast(fragment: DocumentFragment): Root {
  return fromDom(fragment, {
    afterTransform(_, node) {
      if (node.type !== "element") return;
      if (!Object.hasOwn(tags, node.tagName)) {
        node.properties.tagName = node.tagName;
        node.tagName = "custom";
      } else {
        const { className, start, align } = node.properties;
        node.properties = { className, start, align };
      }
    },
  }) as Root;
}

export function parseResults(results: SortedResult[]): SearchResultItem[] {
  const items: SearchResultItem[] = [];
  const tables = new Map<string, SearchResultTable>();
  const template = document.createElement("template");
  for (const result of results) {
    if (result.type === "page") tables.clear();
    template.innerHTML = micromark(result.content, markdown);
    const record = { ...result, hastContent: toHast(template.content) };
    const table = template.content.firstElementChild;
    if (!(table instanceof HTMLTableElement) || !table.rows.length) {
      items.push(record);
      continue;
    }
    let group = result.table ? tables.get(result.table) : undefined;
    if (!group) {
      const columns = table.rows[0].cells.length;
      const body = table.tHead && table.tBodies.item(0);
      body?.remove();
      group = {
        type: "table",
        id: result.id,
        columns,
        header: body ? toHast(template.content) : undefined,
        rows: [],
      };
      items.push(group);
      if (result.table) tables.set(result.table, group);
    }
    group.rows.push(record);
  }
  return items;
}
