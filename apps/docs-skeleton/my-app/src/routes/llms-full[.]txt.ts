import { createFileRoute } from "@tanstack/solid-router";

import { docsLlms } from "@/lib/source";

export const Route = createFileRoute("/llms-full.txt")({
  server: {
    handlers: {
      GET: async ({ request }) =>
        (await docsLlms.serve(new URL(request.url).pathname)) ??
        new Response(undefined, { status: 404 }),
    },
  },
});
