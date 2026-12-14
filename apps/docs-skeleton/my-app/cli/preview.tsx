import { render } from "@solidjs/web";
import Body, { frontmatter } from "virtual:preview-document";

import { mdxComponents } from "../src/components/mdx";
import "../src/styles/app.css";

const { title, description } = frontmatter;
if (title) document.title = title;

render(
  () => (
    <article class="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-8 sm:px-8 sm:py-12">
      {title && <h1 class="text-3xl font-semibold tracking-tight">{title}</h1>}
      {description && (
        <p class="text-lg text-fd-muted-foreground">{description}</p>
      )}
      <div class="prose flex-1">
        <Body components={mdxComponents} />
      </div>
    </article>
  ),
  document.getElementById("preview")!,
);
