import { loader } from "fumadocs-core/source";
import { readdir } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { docsRoute } from "../src/lib/docs-route.mjs";

const root = fileURLToPath(new URL("../content/docs/", import.meta.url));

async function loadPages() {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const paths = [];
  for (const entry of entries) {
    if (!entry.isFile() || !/\.mdx?$/u.test(entry.name)) continue;
    const parts = relative(root, join(entry.parentPath, entry.name)).split(sep);
    if (parts.some((part) => part.startsWith(".") || part === "node_modules"))
      continue;
    paths.push(parts.join("/"));
  }
  return loader({
    baseUrl: docsRoute,
    source: {
      files: paths.sort().map((path) => ({ type: "page", path, data: {} })),
    },
  });
}

function routePath(route) {
  // Validate the origin separately: URL would silently remove dot segments from the path.
  const [target] = route.split(/[?#]/u, 1);
  const origin = /^https?:\/\/[^/\\]+/iu.exec(target)?.[0];
  if (origin) new URL(origin);
  const path = origin ? target.slice(origin.length) || "/" : target;
  if (!path.startsWith("/") || path.startsWith("//"))
    throw new Error(`No docs page for ${route}`);
  return path
    .replace(/\/+$/u, "")
    .split("/")
    .map((part) => {
      const segment = decodeURIComponent(part);
      if (segment === "." || segment === ".." || /[/\\]/u.test(segment)) {
        throw new Error(`Invalid docs path segment: ${part}`);
      }
      return encodeURI(segment).replace(/[#?]/gu, encodeURIComponent);
    })
    .join("/");
}

export default async function resolveRoute(route) {
  const path = routePath(route);
  const source = await loadPages();
  const page = source.getPageByUrl(path);
  if (!page) throw new Error(`No docs page for ${route}`);
  return join(root, page.path);
}
