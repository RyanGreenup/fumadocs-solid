import { mountPreview } from "solid-mdx/render/client";
import Body, { frontmatter } from "virtual:preview-document";

import { mdxComponents } from "../../src/components/mdx";
import "../../src/styles/app.css";

document.documentElement.dataset.colorScheme = "system";

mountPreview(
  { default: Body, frontmatter },
  {
    components: mdxComponents,
    classes: {
      article:
        "mx-auto flex max-w-3xl flex-col gap-6 px-5 py-8 sm:px-8 sm:py-12",
      title: "docs-title",
      description: "text-lg text-fd-muted-foreground",
      body: "prose flex-1",
    },
  },
);
