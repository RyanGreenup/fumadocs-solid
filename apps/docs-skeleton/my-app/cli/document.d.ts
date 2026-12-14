declare module "virtual:preview-document" {
  import type { PreviewDocument } from "solid-mdx/render/client";

  import type { mdxComponents } from "@/components/mdx";

  type Document = PreviewDocument<typeof mdxComponents>;
  const Body: Document["default"];
  export const frontmatter: Document["frontmatter"];
  export default Body;
}
