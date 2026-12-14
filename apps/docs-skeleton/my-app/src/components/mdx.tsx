import { Accordion, Accordions } from "fumadocs-ui/components/accordion";
import { Banner } from "fumadocs-ui/components/banner";
import { File, Files, Folder } from "fumadocs-ui/components/files";
import { GithubInfo } from "fumadocs-ui/components/github-info";
import { ImageZoom, Lightbox } from "fumadocs-ui/components/image-zoom";
import { InlineTOC } from "fumadocs-ui/components/inline-toc";
import { Step, Steps } from "fumadocs-ui/components/steps";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import { TypeTable } from "fumadocs-ui/components/type-table";
import defaultMdxComponents from "fumadocs-ui/mdx";

import { asciinemaComponents } from "./asciinema";
import { carouselComponents } from "./carousel";
import { chartComponents } from "./chart";
import { datatableComponents } from "./datatable";
import { diagramComponents } from "./diagram";
import { flamegraphComponents } from "./flamegraph";
import { kitComponents } from "./kit";
import { mermaidComponents } from "./mermaid";
import { timelineComponents } from "./timeline";

export const mdxComponents = {
  ...defaultMdxComponents,
  ...asciinemaComponents,
  ...carouselComponents,
  ...diagramComponents,
  ...chartComponents,
  ...datatableComponents,
  ...flamegraphComponents,
  ...kitComponents,
  ...mermaidComponents,
  ...timelineComponents,
  Accordion,
  Accordions,
  Banner,
  File,
  Files,
  Folder,
  GithubInfo,
  ImageZoom,
  Lightbox,
  InlineTOC,
  Step,
  Steps,
  Tab,
  Tabs,
  TypeTable,
};
