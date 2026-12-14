import type { ComponentProps, JSX } from "@solidjs/web";
import type { TOCItemType } from "fumadocs-core/toc";

import { SquarePen } from "@lucide/solid";
import {
  type Component,
  createContext,
  createEffect,
  createMemo,
  createSignal,
  dynamicComponent,
  omit,
  Show,
  useContext,
} from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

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
} | null>(null);

export function useDocsPage() {
  const context = useContext(PageContext);
  if (!context)
    throw new Error(
      "Please use page components under <DocsPage /> (`fumadocs-ui/layouts/docs/page`).",
    );
  return context;
}

const defaultTOC = { provider: TOCProvider, main: TOC, popover: TOCPopover };

export function DocsPage(props: DocsPageProps) {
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
    get container() {
      return props.slots?.container ?? Container;
    },
  };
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
      Boolean(props.toc?.length || options?.header || options?.footer)
    );
  });
  const Provider = dynamicComponent(() => slots.toc.provider);
  const TocPopover = dynamicComponent(() => slots.toc.popover);
  const PageContainer = dynamicComponent(() => slots.container);
  const PageBreadcrumb = dynamicComponent(() => slots.breadcrumb);
  const PageFooter = dynamicComponent(() => slots.footer);
  const MainTOC = dynamicComponent(() => slots.toc.main);
  const empty: TOCItemType[] = [];

  return (
    <PageContext value={context}>
      <Provider
        single={props.tableOfContent?.single}
        toc={tocEnabled() || popoverEnabled() ? (props.toc ?? empty) : empty}
      >
        <Show when={popoverEnabled()}>
          {props.tableOfContentPopover?.component ?? (
            <TocPopover
              {...omit(
                props.tableOfContentPopover ?? {},
                "enabled",
                "component",
              )}
            />
          )}
        </Show>
        <PageContainer {...containerProps}>
          <Show when={props.breadcrumb?.enabled !== false}>
            {props.breadcrumb?.component ?? (
              <PageBreadcrumb
                {...omit(props.breadcrumb ?? {}, "enabled", "component")}
              />
            )}
          </Show>
          {props.children}
          <Show when={props.footer?.enabled !== false}>
            {props.footer?.component ?? (
              <PageFooter
                {...omit(props.footer ?? {}, "enabled", "component")}
              />
            )}
          </Show>
        </PageContainer>
        <Show when={tocEnabled()}>
          {props.tableOfContent?.component ?? (
            <MainTOC
              {...omit(
                props.tableOfContent ?? {},
                "enabled",
                "component",
                "single",
              )}
            />
          )}
        </Show>
      </Provider>
    </PageContext>
  );
}

export function EditOnGitHub(props: ComponentProps<"a">) {
  return (
    <a
      target="_blank"
      rel="noreferrer noopener"
      {...props}
      class={cn(
        buttonVariants({
          variant: "secondary",
          size: "sm",
        }),
        "gap-1.5 not-prose",
        props.class,
      )}
    >
      {props.children ?? (
        <>
          <SquarePen class="size-3.5" />
          {t("Edit on GitHub")}
        </>
      )}
    </a>
  );
}

/**
 * Add typography styles
 */
export function DocsBody(props: ComponentProps<"div">) {
  return <div {...props} class={cn("prose flex-1", props.class)} />;
}

export function DocsDescription(props: ComponentProps<"p">) {
  const description = createMemo(() => props.children);
  return (
    <Show when={description() !== undefined}>
      <p
        {...omit(props, "children")}
        class={cn("mb-8 text-lg text-fd-muted-foreground", props.class)}
      >
        {description()}
      </p>
    </Show>
  );
}

export function DocsTitle(props: ComponentProps<"h1">) {
  return (
    <h1 {...props} class={cn("text-[1.75em] font-semibold", props.class)} />
  );
}

export function PageLastUpdate(
  props: Omit<ComponentProps<"p">, "children"> & { date: Date },
) {
  const [date, setDate] = createSignal("");
  createEffect(
    () => props.date,
    (value) => {
      setDate(value.toLocaleDateString());
    },
  );

  return (
    <p
      {...omit(props, "date")}
      class={cn("text-sm text-fd-muted-foreground", props.class)}
    >
      {t("Last updated on")} {date()}
    </p>
  );
}

export {
  type BreadcrumbProps,
  Breadcrumb as PageBreadcrumb,
} from "./slots/breadcrumb";
export { type FooterProps, Footer as PageFooter } from "./slots/footer";
export {
  MarkdownCopyButton,
  ViewOptionsPopover,
} from "@/layouts/shared/page-actions";
