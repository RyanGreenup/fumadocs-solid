import type { ComponentProps, JSX } from "@solidjs/web";

import { createEffect } from "solid-js";

import { useSearch } from "./context";

function highlightRegistry(): globalThis.Highlight {
  const highlight =
    CSS.highlights.get("fd-search") ?? new globalThis.Highlight();
  CSS.highlights.set("fd-search", highlight);
  return highlight;
}

/** Highlights the words of the query. The returned function removes them again. */
function highlightWords(element: HTMLElement, query: string): () => void {
  const words = query
    .trim()
    .replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`)
    .replaceAll(/\s+/gu, "|");
  const regex = new RegExp(words, "giu");
  const highlight = highlightRegistry();
  const walker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_ELEMENT + NodeFilter.SHOW_TEXT,
    (node) => {
      if (!(node instanceof Element)) {
        return NodeFilter.FILTER_ACCEPT;
      }
      return node.matches("[data-highlight-ignore]")
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_SKIP;
    },
  );
  const ranges: StaticRange[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    for (const match of (node.textContent ?? "").matchAll(regex)) {
      const range = new StaticRange({
        startContainer: node,
        endContainer: node,
        startOffset: match.index,
        endOffset: match.index + match[0].length,
      });
      highlight.add(range);
      ranges.push(range);
    }
  }
  return () => {
    for (const range of ranges) {
      highlight.delete(range);
    }
  };
}

/** Highlights the words of the query in the text inside it. */
function Highlight(props: ComponentProps<"div">): JSX.Element {
  const search = useSearch();
  let element!: HTMLDivElement;
  createEffect(
    () => search.query,
    (query) =>
      query.trim() && globalThis.Highlight !== undefined
        ? highlightWords(element, query)
        : undefined,
  );
  return <div {...props} ref={element} />;
}

export { Highlight };
