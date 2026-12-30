import { createFileRoute } from "@tanstack/solid-router";

import { renderOGImage } from "@/lib/og.server";
import { appName } from "@/lib/shared";
import { source } from "@/lib/source";

export const Route = createFileRoute("/og/docs/$")({
  server: {
    handlers: {
      GET: ({ params: { _splat: path = "" } }) => {
        const slugs = path
          .split("/")
          .filter((v) => v.length > 0)
          .slice(0, -1);
        const page = source.getPage(slugs);
        if (!page) {
          return new Response(undefined, { status: 404 });
        }

        return renderOGImage({
          title: page.data.title,
          description: page.data.description,
          site: appName,
        });
      },
    },
  },
});
