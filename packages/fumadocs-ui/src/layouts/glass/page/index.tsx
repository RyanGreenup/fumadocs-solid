import type { ComponentProps } from "@solidjs/web";
import type { TOCItemType } from "fumadocs-core/toc";

import { createContext, omit, useContext } from "solid-js";

import { cn } from "@/utils/cn";

import { Breadcrumb } from "./slots/breadcrumb";
import { Footer } from "./slots/footer";
import { TOC, type TOCProps, TOCProvider } from "./slots/toc";

export interface DocsPageProps extends ComponentProps<"article"> {
  toc?: TOCItemType[];

  /**
   * Extend the page to fill all available space
   *
   * @defaultValue false
   */
  full?: boolean | undefined;

  tableOfContent?: TOCProps;
}

const PageContext = createContext<{
  full: boolean;
}>();

export function useDocsPage() {
  return useContext(PageContext);
}

const empty: never[] = [];

export function DocsPage(props: DocsPageProps) {
  const page = {
    get full() {
      return props.full ?? false;
    },
  };
  return (
    <PageContext value={page}>
      <TOCProvider toc={props.toc ?? empty}>
        <main
          {...omit(props, "full", "toc", "tableOfContent")}
          id="nd-page"
          data-fd-full={page.full}
          class={cn(
            "flex flex-col gap-2 p-6 pb-16 min-w-0 [grid-area:main] md:pt-16 md:pb-8",
            page.full && "layout:[--fd-main-width:1200px]",
            props.class,
          )}
        >
          <Breadcrumb />
          {props.children}
          <Footer />
        </main>
        <TOC {...props.tableOfContent} />
      </TOCProvider>
    </PageContext>
  );
}

export {
  DocsBody,
  DocsDescription,
  DocsTitle,
  EditOnGitHub,
  PageLastUpdate,
} from "@/layouts/notebook/page/parts";
export {
  MarkdownCopyButton,
  ViewOptionsPopover,
} from "@/layouts/shared/page-actions";
