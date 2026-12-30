import { redirect } from "@tanstack/solid-router";
import {
  createMiddleware,
  createCsrfMiddleware,
  createStart,
} from "@tanstack/solid-start";
import { isMarkdownPreferred } from "fumadocs-core/negotiation";

import { docsRoute } from "@/lib/shared";

const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

const llmMiddleware = createMiddleware().server(({ next, request }) => {
  const url = new URL(request.url);

  // files like `/docs/page.md` are served by their routes
  if (
    url.pathname.startsWith(docsRoute) &&
    !url.pathname.endsWith(".md") &&
    !url.pathname.endsWith(".txt") &&
    isMarkdownPreferred(request)
  ) {
    url.pathname += ".md";

    // this URL has two representations, selected by `Accept`
    redirect({ throw: true, href: url.href, headers: { Vary: "Accept" } });
  }

  return next();
});

export const startInstance = createStart(() => ({
  requestMiddleware: [csrfMiddleware, llmMiddleware],
}));
