import type { TOCItemType } from "fumadocs-core/toc";

import { SidebarIcon } from "@lucide/solid";
import { dynamic, type ComponentProps } from "@solidjs/web";
import {
  type Component,
  createContext,
  omit,
  useContext,
  createMemo,
  Show,
} from "solid-js";

import { SidebarCollapseTrigger, useSidebar } from "@/components/sidebar/base";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";

import { useSpaciousLayout } from "..";
import {
  Breadcrumb,
  type BreadcrumbProps,
  useBreadcrumbItems,
} from "./slots/breadcrumb";
import { Footer, type FooterProps } from "./slots/footer";
import {
  TOC,
  TOCDropdown,
  TOCPopover,
  TOCProvider,
  type TOCDropdownProps,
  type TOCPopoverProps,
  type TOCProps,
  type TOCProviderProps,
} from "./slots/toc";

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

export interface DocsPageProps extends ComponentProps<"article"> {
  toc?: TOCItemType[];
  /**
   * Extend the page to fill all available space
   *
   * @defaultValue false
   */
  full?: boolean;
  slots?: Partial<DocsPageSlots>;
  footer?: FooterProps & { enabled?: boolean };
  breadcrumb?: BreadcrumbProps & { enabled?: boolean };
  tableOfContent?: TOCProps &
    Pick<TOCProviderProps, "single"> & { enabled?: boolean };
  tableOfContentPopover?: TOCPopoverProps & { enabled?: boolean };
}

const PageContext = createContext<{
  full: boolean;
  slots: DocsPageSlots;
}>();

export function useDocsPage() {
  return useContext(PageContext);
}

const empty: never[] = [];

const defaultTOC = {
  provider: TOCProvider,
  main: TOC,
  popover: TOCPopover,
  dropdown: TOCDropdown,
};

export function DocsPage(props: DocsPageProps) {
  const slots: DocsPageSlots = {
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
  const page = {
    get full() {
      return props.full ?? false;
    },
    slots,
  };
  const Provider = dynamic(() => slots.toc.provider);
  const MainTOC = dynamic(() => slots.toc.main);
  const Popover = dynamic(() => slots.toc.popover);
  const Dropdown = dynamic(() => slots.toc.dropdown);
  const PageBreadcrumb = dynamic(() => slots.breadcrumb);
  const PageFooter = dynamic(() => slots.footer);
  const tocEnabled = () => props.tableOfContent?.enabled ?? !page.full;
  const popoverEnabled = () =>
    props.tableOfContentPopover?.enabled ??
    Boolean(
      props.toc?.length ||
      props.tableOfContentPopover?.header ||
      props.tableOfContentPopover?.footer,
    );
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
  const layout = useSpaciousLayout();
  const Actions = dynamic(() => layout.slots.actions);
  const hasFolders = createMemo(
    () =>
      props.breadcrumb?.enabled !== false &&
      useBreadcrumbItems(props.breadcrumb).length > 0,
  );

  return (
    <PageContext value={page}>
      <Provider
        single={props.tableOfContent?.single}
        toc={tocEnabled() || popoverEnabled() ? (props.toc ?? empty) : empty}
      >
        <div class="sticky top-[calc(var(--fd-banner-height,0px)+var(--fd-header-height))] z-30 [grid-area:toc-popover] self-start md:hidden">
          {popoverEnabled() && (
            <Popover {...omit(props.tableOfContentPopover ?? {}, "enabled")} />
          )}
          <div class="absolute inset-x-2 top-full h-[calc(var(--fd-layout-height)-var(--fd-header-height)-100%)] rounded-t-2xl border-x border-t outline-8 outline-fd-card [clip-path:inset(0_-8px_-8px)] bg-origin-border bg-linear-to-b from-fd-background to-transparent to-[16px] pointer-events-none" />
        </div>
        <main
          id="nd-page-panel"
          class="@container flex flex-col min-w-0 [grid-area:main] mx-2 bg-fd-background md:ms-0 md:my-2 md:border"
        >
          <header
            class={cn(
              "sticky top-[calc(var(--fd-banner-height,0px)+--spacing(2)+1px)] z-10 flex items-center gap-1.5 h-(--fd-header-height) ps-6 pe-4 bg-linear-to-b from-fd-background to-transparent pointer-events-none *:pointer-events-auto max-md:hidden",
              // the panel's frame stays in view while the window scrolls: its border is drawn on the background over the page, its outer shadow covers the page outside of it
              "before:absolute before:-inset-x-px before:-top-px before:h-[calc(var(--fd-layout-height)---spacing(4))] before:rounded-2xl before:shadow-[inset_0_0_0_1px_var(--color-fd-border),inset_0_0_0_1px_var(--color-fd-background),var(--shadow-sm),0_0_0_--spacing(4)_var(--color-fd-card)]",
              // shorter fade for an empty header start
              hasFolders() || popoverEnabled() ? "from-50%" : "to-40%",
            )}
          >
            <ExpandSidebar />
            {props.breadcrumb?.enabled !== false && (
              <PageBreadcrumb {...omit(props.breadcrumb ?? {}, "enabled")} />
            )}
            {popoverEnabled() && (
              <div
                class={cn(
                  "flex items-center gap-1.5 min-w-0 transition-[opacity,visibility] duration-300 motion-reduce:transition-none",
                  // in place of the hidden TOC
                  tocEnabled() &&
                    !(
                      layout.props.aiChat?.open &&
                      "panel" in layout.props.aiChat
                    ) &&
                    "invisible opacity-0 @max-5xl:visible @max-5xl:opacity-100 @max-5xl:transition-none",
                )}
              >
                {hasFolders() && (
                  <span class="text-sm text-fd-muted-foreground/50">/</span>
                )}
                <Dropdown
                  {...omit(props.tableOfContentPopover ?? {}, "enabled")}
                />
              </div>
            )}
            <Actions class="ms-auto" />
          </header>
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
              {props.breadcrumb?.enabled !== false && (
                <PageBreadcrumb
                  {...omit(props.breadcrumb ?? {}, "enabled")}
                  class={cn("md:hidden", props.breadcrumb?.class)}
                />
              )}
              {props.children}
              {props.footer?.enabled !== false && (
                <PageFooter {...omit(props.footer ?? {}, "enabled")} />
              )}
            </article>
            {tocEnabled() && (
              <MainTOC
                {...omit(props.tableOfContent ?? {}, "enabled", "single")}
              />
            )}
          </div>
        </main>
      </Provider>
    </PageContext>
  );
}

function ExpandSidebar() {
  const sidebar = useSidebar();
  return (
    <Show when={sidebar.collapsed}>
      <SidebarCollapseTrigger
        class={cn(
          buttonVariants({ variant: "ghost", size: "icon-sm" }),
          "-ms-2 size-8 text-fd-muted-foreground",
        )}
      >
        <SidebarIcon />
      </SidebarCollapseTrigger>
    </Show>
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
  type BreadcrumbProps,
  Breadcrumb as PageBreadcrumb,
} from "./slots/breadcrumb";
export { type FooterProps, Footer as PageFooter } from "./slots/footer";
export {
  MarkdownCopyButton,
  ViewOptionsPopover,
} from "@/layouts/shared/page-actions";
