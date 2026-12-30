/** Removes the trailing slash of a URL or path, except for the root. */
export function normalize(urlOrPath: string): string {
  if (urlOrPath.length > 1 && urlOrPath.endsWith("/")) {
    return urlOrPath.slice(0, -1);
  }
  return urlOrPath;
}

/**
 * @returns if `href` is matching the given pathname
 */
export function isActive(
  href: string,
  pathname: string,
  nested = false,
): boolean {
  const target = normalize(href);
  const current = normalize(pathname);

  return target === current || (nested && current.startsWith(`${target}/`));
}

/** the URL hash without `#`, decoded like the browser does to find its target */
export function getHash(): string {
  const hash = globalThis.location.hash.slice(1);
  try {
    return decodeURIComponent(hash);
  } catch {
    return hash;
  }
}
