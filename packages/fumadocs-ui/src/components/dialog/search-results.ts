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
  const root = fromDom(fragment, {
    afterTransform(_, node) {
      if (node.type !== "element") {
        return;
      }
      if (Object.hasOwn(tags, node.tagName)) {
        const { className, start, align } = node.properties;
        node.properties = { className, start, align };
      } else {
        node.properties.tagName = node.tagName;
        node.tagName = "custom";
      }
    },
  });
  if (root.type !== "root") {
    throw new TypeError(`Expected a hast root, received ${root.type}`);
  }
  return root;
}

/** Describes the table in the template, taking its body rows out of the header. */
function createTable(
  id: string,
  template: HTMLTemplateElement,
  table: HTMLTableElement,
): SearchResultTable {
  const columns = table.rows[0].cells.length;
  const body = table.tHead && table.tBodies.item(0);
  body?.remove();
  return {
    type: "table",
    id,
    columns,
    header: body ? toHast(template.content) : undefined,
    rows: [],
  };
}

/** Renders the Markdown of each result, and groups the rows of the same table. */
export function parseResults(results: SortedResult[]): SearchResultItem[] {
  const items: SearchResultItem[] = [];
  const tables = new Map<string, SearchResultTable>();
  const template = document.createElement("template");

  function groupOf(
    result: SortedResult,
    table: HTMLTableElement,
  ): SearchResultTable {
    const name = result.table ?? "";
    const known = tables.get(name);
    if (known) {
      return known;
    }
    const group = createTable(result.id, template, table);
    items.push(group);
    if (name !== "") {
      tables.set(name, group);
    }
    return group;
  }

  for (const result of results) {
    if (result.type === "page") {
      tables.clear();
    }
    template.innerHTML = micromark(result.content, markdown);
    const record = { ...result, hastContent: toHast(template.content) };
    const table = template.content.firstElementChild;
    if (table instanceof HTMLTableElement && table.rows.length > 0) {
      groupOf(result, table).rows.push(record);
    } else {
      items.push(record);
    }
  }
  return items;
}
