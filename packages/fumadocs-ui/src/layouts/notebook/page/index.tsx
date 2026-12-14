import type { TOCItemType } from "fumadocs-core/toc";

import { dynamic, type ComponentProps, type JSX } from "@solidjs/web";
import { type Component, createContext, omit, useContext } from "solid-js";

import { Breadcrumb, type BreadcrumbProps } from "./slots/breadcrumb";
import { Container } from "./slots/container";
import { Footer, type FooterProps } from "./slots/footer";
import {
  TOC,
  TOCPopover,
  TOCProvider,
  type TOCProviderProps,
  type TOCPopoverProps,
  type TOCProps,
} from "./slots/toc";

export interface DocsPageProps extends ComponentProps<"article"> {
  toc?: TOCItemType[];
  /**
   * Extend the page to fill all available space
   *
   * @defaultValue false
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

const PageContext = createContext<{
  full: NonNullable<DocsPageProps["full"]>;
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
};

export function DocsPage(props: DocsPageProps) {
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
  const Popover = dynamic(() => slots.toc.popover);
  const PageContainer = dynamic(() => slots.container);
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

  return (
    <PageContext value={page}>
      <Provider
        single={props.tableOfContent?.single}
        toc={tocEnabled() || popoverEnabled() ? (props.toc ?? empty) : empty}
      >
        {popoverEnabled() &&
          (props.tableOfContentPopover?.component ?? (
            <Popover
              {...omit(
                props.tableOfContentPopover ?? {},
                "enabled",
                "component",
              )}
            />
          ))}
        <PageContainer {...container}>
          {props.breadcrumb?.enabled !== false &&
            (props.breadcrumb?.component ?? (
              <PageBreadcrumb
                {...omit(props.breadcrumb ?? {}, "enabled", "component")}
              />
            ))}
          {props.children}
          {props.footer?.enabled !== false &&
            (props.footer?.component ?? (
              <PageFooter
                {...omit(props.footer ?? {}, "enabled", "component")}
              />
            ))}
        </PageContainer>
        {tocEnabled() &&
          (props.tableOfContent?.component ?? (
            <MainTOC
              {...omit(
                props.tableOfContent ?? {},
                "enabled",
                "single",
                "component",
              )}
            />
          ))}
      </Provider>
    </PageContext>
  );
}

export {
  DocsBody,
  DocsDescription,
  DocsTitle,
  EditOnGitHub,
  PageLastUpdate,
} from "./parts";
export {
  type BreadcrumbProps,
  Breadcrumb as PageBreadcrumb,
} from "./slots/breadcrumb";
export { type FooterProps, Footer as PageFooter } from "./slots/footer";
export {
  MarkdownCopyButton,
  ViewOptionsPopover,
} from "@/layouts/shared/page-actions";
