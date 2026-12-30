import type { ComponentProps, JSX } from "@solidjs/web";
import type { TOCItemType } from "fumadocs-core/toc";
import type { Component, Accessor } from "solid-js";

import { dynamic } from "@solidjs/web";
import { omit, Show } from "solid-js";

import { cn } from "@/utils/cn";

import type { BreadcrumbProps } from "./slots/breadcrumb";
import type { FooterProps } from "./slots/footer";
import type {
  TOCProviderProps,
  TOCProps,
  TOCPopoverProps,
  TOCDropdownProps,
} from "./slots/toc";

import { PageContext } from "./context";
import { PageHeader } from "./header";
import { usePartProps } from "./part-props";
import { Breadcrumb } from "./slots/breadcrumb";
import { Footer } from "./slots/footer";
import { TOCProvider, TOC, TOCPopover, TOCDropdown } from "./slots/toc";

interface DocsPageSlots {
  toc: {
    provider: Component<TOCProviderProps>;
    main: Component<TOCProps>;
    popover: Component<TOCPopoverProps>;
    dropdown: Component<TOCDropdownProps>;
  };
  footer: Component<FooterProps>;
  breadcrumb: Component<BreadcrumbProps>;
}

interface DocsPageProps extends ComponentProps<"article"> {
  toc?: TOCItemType[];
  /**
   * Extend the page to fill all available space
   *
   * @default false
   */
  full?: boolean;
  slots?: Partial<DocsPageSlots>;
  footer?: FooterProps & { enabled?: boolean };
  breadcrumb?: BreadcrumbProps & { enabled?: boolean };
  tableOfContent?: TOCProps &
    Pick<TOCProviderProps, "single"> & { enabled?: boolean };
  tableOfContentPopover?: TOCPopoverProps & { enabled?: boolean };
}

const empty: never[] = [];

const defaultTOC = {
  provider: TOCProvider,
  main: TOC,
  popover: TOCPopover,
  dropdown: TOCDropdown,
};

/** The slots of a page, or their defaults. */
function usePageSlots(props: DocsPageProps): DocsPageSlots {
  return {
    get breadcrumb() {
      return props.slots?.breadcrumb ?? Breadcrumb;
    },
    get footer() {
      return props.slots?.footer ?? Footer;
    },
    get toc() {
      return props.slots?.toc ?? defaultTOC;
    },
  };
}

/** Whether the page shows its table of contents in a popover. */
function usePopoverEnabled(props: DocsPageProps): Accessor<boolean> {
  return () =>
    props.tableOfContentPopover?.enabled ??
    ((props.toc?.length ?? 0) !== 0 ||
      Boolean(props.tableOfContentPopover?.header) ||
      Boolean(props.tableOfContentPopover?.footer));
}

/** A page of the layout, with its table of contents, breadcrumb and footer. */
function DocsPage(props: DocsPageProps): JSX.Element {
  const slots = usePageSlots(props);
  const page = {
    get full() {
      return props.full ?? false;
    },
    slots,
  };
  const Provider = dynamic(() => slots.toc.provider);
  const MainTOC = dynamic(() => slots.toc.main);
  const Popover = dynamic(() => slots.toc.popover);
  const PageBreadcrumb = dynamic(() => slots.breadcrumb);
  const PageFooter = dynamic(() => slots.footer);
  const tocEnabled = (): boolean => props.tableOfContent?.enabled ?? !page.full;
  const popoverEnabled = usePopoverEnabled(props);
  const container = omit(
    props,
    "toc",
    "tableOfContent",
    "tableOfContentPopover",
    "full",
    "slots",
    "breadcrumb",
    "footer",
    "children",
  );
  const parts = usePartProps(props);
  return (
    <PageContext value={page}>
      <Provider
        single={props.tableOfContent?.single}
        toc={tocEnabled() || popoverEnabled() ? (props.toc ?? empty) : empty}
      >
        <div class="sticky top-[calc(var(--fd-banner-height,0px)+var(--fd-header-height))] z-30 [grid-area:toc-popover] self-start md:hidden">
          <Show when={popoverEnabled()}>
            <Popover {...parts.tableOfContentPopoverProps()} />
          </Show>
          <div class="absolute inset-x-2 top-full h-[calc(var(--fd-layout-height)-var(--fd-header-height)-100%)] rounded-t-2xl border-x border-t outline-8 outline-fd-card [clip-path:inset(0_-8px_-8px)] bg-origin-border bg-linear-to-b from-fd-background to-transparent to-[16px] pointer-events-none" />
        </div>
        <main
          id="nd-page-panel"
          class="@container flex flex-col min-w-0 [grid-area:main] mx-2 bg-fd-background md:ms-0 md:my-2 md:border"
        >
          <PageHeader
            parts={parts}
            breadcrumb={props.breadcrumb}
            tocEnabled={tocEnabled()}
            popoverEnabled={popoverEnabled()}
          />
          <div class="flex flex-1 items-start px-4 md:px-[max(--spacing(6),calc((100%-var(--fd-page-width)-var(--fd-toc-width))/2))]">
            <article
              {...container}
              data-full={page.full}
              class={cn(
                "flex flex-col gap-4 w-full min-w-0 max-w-(--fd-page-width) pt-6 pb-8",
                page.full && "layout:[--fd-page-width:1200px]",
                props.class,
              )}
              id="nd-page"
            >
              <Show when={props.breadcrumb?.enabled !== false}>
                <PageBreadcrumb
                  {...parts.breadcrumbProps()}
                  class={cn("md:hidden", props.breadcrumb?.class)}
                />
              </Show>
              {props.children}
              <Show when={props.footer?.enabled !== false}>
                <PageFooter {...parts.footerProps()} />
              </Show>
            </article>
            <Show when={tocEnabled()}>
              <MainTOC {...parts.tableOfContentProps()} />
            </Show>
          </div>
        </main>
      </Provider>
    </PageContext>
  );
}

export type { DocsPageSlots, DocsPageProps };
export { DocsPage };
export {
  DocsBody,
  DocsDescription,
  DocsTitle,
  EditOnGitHub,
  PageLastUpdate,
} from "@/layouts/notebook/page/parts";
export {
  type BreadcrumbProps,
  Breadcrumb as PageBreadcrumb,
} from "./slots/breadcrumb";
export { type FooterProps, Footer as PageFooter } from "./slots/footer";
export {
  MarkdownCopyButton,
  ViewOptionsPopover,
} from "@/layouts/shared/page-actions";
export { useDocsPage } from "./context";
