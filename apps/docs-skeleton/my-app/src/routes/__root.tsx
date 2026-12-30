import type { JSX } from "@solidjs/web";

import { createRootRoute, HeadContent, Scripts } from "@tanstack/solid-router";
import { RootProvider } from "fumadocs-ui/provider/tanstack";

import { appName } from "@/lib/shared";
import siteCss from "@/styles/site.css?url";

function RootDocument(props: { children: JSX.Element }): JSX.Element {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body class="flex flex-col min-h-screen">
        <RootProvider>{props.children}</RootProvider>
        <Scripts />
      </body>
    </html>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        // oxlint-disable-next-line unicorn/text-encoding-identifier-case -- HTML requires the dash
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: appName,
      },
    ],
    links: [
      { rel: "stylesheet", href: siteCss },
      { rel: "icon", href: "/home/mark.png" },
    ],
  }),
  shellComponent: RootDocument,
});
