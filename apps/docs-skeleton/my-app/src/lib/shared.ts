export const appName = "Tanstack Start";
export { docsRoute } from "./docs-route.mjs";
export const docsImageRoute = "/og/docs";

// fill this with your actual GitHub info, for example:
export const gitConfig = {
  user: "fuma-nama",
  repo: "fumadocs",
  branch: "main",
};

export function getPageImageUrl(page: { slugs: string[]; locale?: string }) {
  const segments = [...page.slugs, "image.webp"];

  const prefix = page.locale ? `/${page.locale}` : "";
  return { segments, url: `${prefix}${docsImageRoute}/${segments.join("/")}` };
}
