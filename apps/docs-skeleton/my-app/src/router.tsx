import { lazyRouteComponent, Router } from "@tanstack/solid-router";

import { routeTree } from "./routeTree.gen";

/**
 * Creates the app's router. TanStack Start calls it once per request on the
 * server, and once in the browser.
 */
export function getRouter(): Router<typeof routeTree> {
  return new Router({
    routeTree,
    defaultPreload: "intent",
    scrollRestoration: true,
    // most visits never render it
    defaultNotFoundComponent: lazyRouteComponent(
      () => import("@/components/not-found"),
      "NotFound",
    ),
  });
}
