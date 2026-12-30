// @ts-check
import { loader } from "fumadocs-core/source";
import { readdir } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { docsRoute } from "../src/lib/docs-route.mjs";

const root = fileURLToPath(new URL("../content/docs/", import.meta.url));

const loadPages = async () => {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const paths = entries
    .filter((entry) => entry.isFile() && /\.mdx?$/u.test(entry.name))
    .map((entry) =>
      relative(root, join(entry.parentPath, entry.name)).split(sep),
    )
    .filter(
      (parts) =>
        !parts.some((part) => part.startsWith(".") || part === "node_modules"),
    )
    .map((parts) => parts.join("/"))
    .toSorted((a, b) => a.localeCompare(b));
  return loader({
    baseUrl: docsRoute,
    source: {
      files: paths.map((path) => ({ type: "page", path, data: {} })),
    },
  });
};

/** @param {string} part - A segment of a route's path. */
const normalizeSegment = (part) => {
  const segment = decodeURIComponent(part);
  if (segment === "." || segment === ".." || /[/\\]/u.test(segment)) {
    throw new Error(`Invalid docs path segment: ${part}`);
  }
  return encodeURI(segment).replaceAll(/[#?]/gu, encodeURIComponent);
};

/** @param {string} route - A path, or a URL whose origin is ignored. */
const routePath = (route) => {
  // Validate the origin separately: URL would silently remove dot segments from the path.
  const [target] = route.split(/[?#]/u, 1);
  const origin = /^https?:\/\/[^/\\]+/iu.exec(target)?.[0] ?? "";
  if (origin !== "" && !URL.canParse(origin)) {
    throw new TypeError(`Invalid URL: ${origin}`);
  }
  const path = target.slice(origin.length);
  const isHome = origin !== "" && path === "";
  if (!isHome && (!path.startsWith("/") || path.startsWith("//"))) {
    throw new Error(`No docs page for ${route}`);
  }
  return path
    .replace(/(?<!\/)\/+$/u, "")
    .split("/")
    .map((part) => normalizeSegment(part))
    .join("/");
};

/**
 * Finds the file of a docs page.
 *
 * @param {string} route - The page's path or URL.
 */
export const run = async (route) => {
  const path = routePath(route);
  const source = await loadPages();
  const page = source.getPageByUrl(path);
  if (!page) {
    throw new Error(`No docs page for ${route}`);
  }
  return join(root, page.path);
};
