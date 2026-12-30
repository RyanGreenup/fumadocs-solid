/* oxlint-disable import/max-dependencies -- the MDX registry imports one module per component */
import { asciinemaComponents } from "./asciinema";
import { carouselComponents } from "./carousel";
import { chartComponents } from "./chart";
import { codeViewerComponents } from "./code-viewer";
import { datatableComponents } from "./datatable";
import { diagramComponents } from "./diagram";
import { flamegraphComponents } from "./flamegraph";
import { kitComponents } from "./kit";
import { uiComponents } from "./mdx-ui";
import { mermaidComponents } from "./mermaid";
import { timelineComponents } from "./timeline";

export const mdxComponents = {
  ...uiComponents,
  ...asciinemaComponents,
  ...carouselComponents,
  ...codeViewerComponents,
  ...diagramComponents,
  ...chartComponents,
  ...datatableComponents,
  ...flamegraphComponents,
  ...kitComponents,
  ...mermaidComponents,
  ...timelineComponents,
};
