import type { ComponentProps, JSX } from "@solidjs/web";
import type { TOCItemType } from "fumadocs-core/toc";
import type { Component } from "solid-js";

import { dynamic } from "@solidjs/web";
import { omit, createMemo } from "solid-js";

import type { BreadcrumbProps } from "./slots/breadcrumb";
import type { FooterProps } from "./slots/footer";
import type { TOCProviderProps, TOCProps } from "./slots/toc";

import { PageContext } from "./context";
import { Breadcrumb } from "./slots/breadcrumb";
import { Container } from "./slots/container";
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
  slots?: Partial<DocsPageSlots>;

  footer?: FooterOptions;
  breadcrumb?: BreadcrumbOptions;
  tableOfContent?: TableOfContentOptions;
}

type TableOfContentOptions = Pick<TOCProviderProps, "single"> &
  TOCProps & {
    enabled?: boolean;
    /**
     * @deprecated use `slots.toc` instead.
     */
    component?: JSX.Element;
  };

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

interface DocsPageSlots {
  toc: {
    provider: Component<TOCProviderProps>;
    main: Component<TOCProps>;
  };
  container: Component<ComponentProps<"article">>;
  footer: Component<FooterProps>;
  breadcrumb: Component<BreadcrumbProps>;
}

const empty: never[] = [];

const defaultTOC = {
  provider: TOCProvider,
  main: TOC,
};

/** A page of the layout, with its table of contents, breadcrumb and footer. */
function DocsPage(props: DocsPageProps): JSX.Element {
  const slots: DocsPageSlots = {
    get breadcrumb() {
      return props.slots?.breadcrumb ?? Breadcrumb;
    },
    get footer() {
      return props.slots?.footer ?? Footer;
    },
    get container() {
      return props.slots?.container ?? Container;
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
  const PageContainer = dynamic(() => slots.container);
  const PageBreadcrumb = dynamic(() => slots.breadcrumb);
  const PageFooter = dynamic(() => slots.footer);
  const tocEnabled = (): boolean => props.tableOfContent?.enabled ?? !page.full;
  const container = omit(
    props,
    "toc",
    "tableOfContent",
    "full",
    "slots",
    "breadcrumb",
    "footer",
    "children",
  );

  const footerProps = createMemo(
    () => omit(props.footer ?? {}, "enabled", "component"),
    { lazy: true },
  );
  const breadcrumbProps = createMemo(
    () => omit(props.breadcrumb ?? {}, "enabled", "component"),
    { lazy: true },
  );
  const tableOfContentProps = createMemo(
    () => omit(props.tableOfContent ?? {}, "enabled", "single", "component"),
    { lazy: true },
  );
  return (
    <PageContext value={page}>
      <Provider
        single={props.tableOfContent?.single}
        toc={tocEnabled() ? (props.toc ?? empty) : empty}
      >
        {tocEnabled() &&
          (props.tableOfContent?.component ?? (
            <MainTOC {...tableOfContentProps()} />
          ))}
        <PageContainer {...container}>
          {props.breadcrumb?.enabled !== false &&
            (props.breadcrumb?.component ?? (
              <PageBreadcrumb {...breadcrumbProps()} />
            ))}
          {props.children}
          {props.footer?.enabled !== false &&
            (props.footer?.component ?? <PageFooter {...footerProps()} />)}
        </PageContainer>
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
