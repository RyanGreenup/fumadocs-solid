import type { TOCItemType } from "fumadocs-core/toc";

import { dynamic, type ComponentProps, type JSX } from "@solidjs/web";
import { type Component, createContext, omit, useContext } from "solid-js";

import { Breadcrumb, type BreadcrumbProps } from "./slots/breadcrumb";
import { Container } from "./slots/container";
import { Footer, type FooterProps } from "./slots/footer";
import {
  TOC,
  TOCProvider,
  type TOCProviderProps,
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
  const PageContainer = dynamic(() => slots.container);
  const PageBreadcrumb = dynamic(() => slots.breadcrumb);
  const PageFooter = dynamic(() => slots.footer);
  const tocEnabled = () => props.tableOfContent?.enabled ?? !page.full;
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

  return (
    <PageContext value={page}>
      <Provider
        single={props.tableOfContent?.single}
        toc={tocEnabled() ? (props.toc ?? empty) : empty}
      >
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
