import { createFileRoute } from "@tanstack/solid-router";
import { createFromSource } from "fumadocs-core/search/server";

import { source } from "@/lib/source";

// A passage that is only a component, such as `<Flamegraph folded={before} />`,
// has no words a reader would search for, and shows in results as raw props.
const hasProse = (content: string): boolean =>
  content
    .replaceAll(/\{[^{}]*\}/gu, "")
    .replaceAll(/<[^<>]*>/gu, "")
    .trim() !== "";

const { GET: search } = createFromSource(source, {
  // https://docs.orama.com/docs/orama-js/supported-languages
  language: "english",
  buildIndex: (page) => {
    const { structuredData } = page.data;
    return {
      title: page.data.title,
      description: page.data.description,
      url: page.url,
      id: page.url,
      structuredData: {
        ...structuredData,
        contents: structuredData.contents.filter(({ content }) =>
          hasProse(content),
        ),
      },
    };
  },
});

export const Route = createFileRoute("/api/search")({
  server: {
    handlers: {
      GET: ({ request }) => search(request),
    },
  },
});
