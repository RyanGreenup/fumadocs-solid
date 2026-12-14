declare module "virtual:preview-document" {
  import type { Component } from "solid-js";

  import type { mdxComponents } from "@/components/mdx";

  const Body: Component<{ components: typeof mdxComponents }>;
  export const frontmatter: { title?: string; description?: string };
  export default Body;
}
