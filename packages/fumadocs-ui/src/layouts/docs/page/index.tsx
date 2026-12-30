import type { ComponentProps, JSX } from "@solidjs/web";
import type { TOCItemType } from "fumadocs-core/toc";
import type { Accessor, Component } from "solid-js";

import { createMemo, dynamicComponent, omit, Show } from "solid-js";

import type { BreadcrumbProps } from "./slots/breadcrumb";
import type { FooterProps } from "./slots/footer";
import type { TOCProviderProps, TOCPopoverProps, TOCProps } from "./slots/toc";

import { PageContext } from "./context";
import { Breadcrumb } from "./slots/breadcrumb";
import { Container } from "./slots/container";
import { Footer } from "./slots/footer";
import { TOC, TOCPopover, TOCProvider } from "./slots/toc";

interface DocsPageProps extends ComponentProps<"article"> {
  toc?: TOCItemType[];

  /**
   * Extend the page to fill all available space
   *
   * @default false
   */
  full?: boolean | undefined;
  slots?: Partial<DocsPageSlots>;

  footer?: FooterOptions;
  breadcrumb?: BreadcrumbOptions;
  tableOfContent?: TableOfContentOptions;
  tableOfContentPopover?: TableOfContentPopoverOptions;
}

interface BreadcrumbOptions extends BreadcrumbProps {
  enabled?: boolean;
  /**
   * @deprecated use `slots.breadcrumb` instead.
   */
  component?: JSX.Element;
}

interface FooterOptions extends FooterProps {
  enabled?: boolean;
  /**
   * @deprecated use `slots.footer` instead.
   */
  component?: JSX.Element;
}

type TableOfContentOptions = Pick<TOCProviderProps, "single"> &
  TOCProps & {
    enabled?: boolean;
    /**
     * @deprecated use `slots.toc` instead.
     */
    component?: JSX.Element;
  };

type TableOfContentPopoverOptions = TOCPopoverProps & {
  enabled?: boolean;
  /**
   * @deprecated use `slots.tocPopover` instead.
   */
  component?: JSX.Element;
};

interface DocsPageSlots {
  toc: {
    provider: Component<TOCProviderProps>;
    main: Component<TOCProps>;
    popover: Component<TOCPopoverProps>;
  };
  container: Component<ComponentProps<"article">>;
  footer: Component<FooterProps>;
  breadcrumb: Component<BreadcrumbProps>;
}

const defaultTOC = { provider: TOCProvider, main: TOC, popover: TOCPopover };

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
    get container() {
      return props.slots?.container ?? Container;
    },
  };
}

interface PartProps {
  tableOfContentProps: Accessor<TOCProps>;
  footerProps: Accessor<FooterProps>;
  breadcrumbProps: Accessor<BreadcrumbProps>;
  tableOfContentPopoverProps: Accessor<TOCPopoverProps>;
}

/** The options of each part, without those that the page reads itself. */
function usePartProps(props: DocsPageProps): PartProps {
  const tableOfContentProps = createMemo(
    () => omit(props.tableOfContent ?? {}, "enabled", "component", "single"),
    { lazy: true },
  );
  const footerProps = createMemo(
    () => omit(props.footer ?? {}, "enabled", "component"),
    { lazy: true },
  );
  const breadcrumbProps = createMemo(
    () => omit(props.breadcrumb ?? {}, "enabled", "component"),
    { lazy: true },
  );
  const tableOfContentPopoverProps = createMemo(
    () => omit(props.tableOfContentPopover ?? {}, "enabled", "component"),
    { lazy: true },
  );
  return {
    tableOfContentProps,
    footerProps,
    breadcrumbProps,
    tableOfContentPopoverProps,
  };
}

/** A page of the layout, with its table of contents, breadcrumb and footer. */
function DocsPage(props: DocsPageProps): JSX.Element {
  const containerProps = omit(
    props,
    "full",
    "toc",
    "tableOfContent",
    "tableOfContentPopover",
    "breadcrumb",
    "footer",
    "slots",
    "children",
  );
  const slots = usePageSlots(props);
  const context = {
    slots,
    get full() {
      return props.full ?? false;
    },
  };
  const tocEnabled = createMemo(
    () => props.tableOfContent?.enabled ?? !context.full,
  );
  const popoverEnabled = createMemo(() => {
    const options = props.tableOfContentPopover;
    return (
      options?.enabled ??
      ((props.toc?.length ?? 0) !== 0 ||
        Boolean(options?.header) ||
        Boolean(options?.footer))
    );
  });
  const Provider = dynamicComponent(() => slots.toc.provider);
  const TocPopover = dynamicComponent(() => slots.toc.popover);
  const PageContainer = dynamicComponent(() => slots.container);
  const PageBreadcrumb = dynamicComponent(() => slots.breadcrumb);
  const PageFooter = dynamicComponent(() => slots.footer);
  const MainTOC = dynamicComponent(() => slots.toc.main);
  const empty: TOCItemType[] = [];

  const parts = usePartProps(props);
  return (
    <PageContext value={context}>
      <Provider
        single={props.tableOfContent?.single}
        toc={tocEnabled() || popoverEnabled() ? (props.toc ?? empty) : empty}
      >
        <Show when={popoverEnabled()}>
          {props.tableOfContentPopover?.component ?? (
            <TocPopover {...parts.tableOfContentPopoverProps()} />
          )}
        </Show>
        <PageContainer {...containerProps}>
          <Show when={props.breadcrumb?.enabled !== false}>
            {props.breadcrumb?.component ?? (
              <PageBreadcrumb {...parts.breadcrumbProps()} />
            )}
          </Show>
          {props.children}
          <Show when={props.footer?.enabled !== false}>
            {props.footer?.component ?? <PageFooter {...parts.footerProps()} />}
          </Show>
        </PageContainer>
        <Show when={tocEnabled()}>
          {props.tableOfContent?.component ?? (
            <MainTOC {...parts.tableOfContentProps()} />
          )}
        </Show>
      </Provider>
    </PageContext>
  );
}

export type { DocsPageProps, DocsPageSlots };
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
