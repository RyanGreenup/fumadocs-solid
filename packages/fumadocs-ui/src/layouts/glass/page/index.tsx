import type { ComponentProps, JSX } from "@solidjs/web";
import type { TOCItemType } from "fumadocs-core/toc";

import { createContext, omit, useContext } from "solid-js";

import { cn } from "@/utils/cn";

import type { TOCProps } from "./slots/toc";

import { Breadcrumb } from "./slots/breadcrumb";
import { Footer } from "./slots/footer";
import { TOC, TOCProvider } from "./slots/toc";

interface DocsPageProps extends ComponentProps<"article"> {
  toc?: TOCItemType[];

  /**
   * Extend the page to fill all available space
   *
   * @default false
   */
  full?: boolean | undefined;

  tableOfContent?: TOCProps;
}

const PageContext = createContext<{
  full: boolean;
}>();

/** Reads the slots and width of the page around a component. */
function useDocsPage(): { full: boolean } {
  return useContext(PageContext);
}

const empty: never[] = [];

/** A page of the layout, with its table of contents, breadcrumb and footer. */
function DocsPage(props: DocsPageProps): JSX.Element {
  const page = {
    get full() {
      return props.full ?? false;
    },
  };
  const rest = omit(props, "full", "toc", "tableOfContent");
  return (
    <PageContext value={page}>
      <TOCProvider toc={props.toc ?? empty}>
        <main
          {...rest}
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

export type { DocsPageProps };
export { useDocsPage, DocsPage };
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
