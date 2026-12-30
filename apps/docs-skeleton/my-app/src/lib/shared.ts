export const appName = "Fumadocs";
export { docsRoute } from "./docs-route.mjs";
export const docsImageRoute = "/og/docs";

// fill this with your actual GitHub info, for example:
export const gitConfig = {
  user: "fuma-nama",
  repo: "fumadocs",
  branch: "main",
};

/** The address of a page's social preview image, and its path segments. */
export function getPageImageUrl(page: { slugs: string[]; locale?: string }): {
  segments: string[];
  url: string;
} {
  const segments = [...page.slugs, "image.webp"];

  const locale = page.locale ?? "";
  const prefix = locale === "" ? "" : `/${locale}`;
  return { segments, url: `${prefix}${docsImageRoute}/${segments.join("/")}` };
}
