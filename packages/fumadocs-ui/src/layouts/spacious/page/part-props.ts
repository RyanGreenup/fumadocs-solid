import type { Accessor } from "solid-js";

import { createMemo, omit } from "solid-js";

import type { DocsPageProps } from "./index";
import type { BreadcrumbProps } from "./slots/breadcrumb";
import type { FooterProps } from "./slots/footer";
import type { TOCProps, TOCPopoverProps } from "./slots/toc";

interface PartProps {
  tableOfContentProps: Accessor<TOCProps>;
  footerProps: Accessor<FooterProps>;
  breadcrumbProps: Accessor<BreadcrumbProps>;
  tableOfContentPopoverProps: Accessor<TOCPopoverProps>;
}

/** The options of each part, without those that the page reads itself. */
function usePartProps(props: DocsPageProps): PartProps {
  const tableOfContentProps = createMemo(
    () => omit(props.tableOfContent ?? {}, "enabled", "single"),
    { lazy: true },
  );
  const footerProps = createMemo(() => omit(props.footer ?? {}, "enabled"), {
    lazy: true,
  });
  const breadcrumbProps = createMemo(
    () => omit(props.breadcrumb ?? {}, "enabled"),
    { lazy: true },
  );
  const tableOfContentPopoverProps = createMemo(
    () => omit(props.tableOfContentPopover ?? {}, "enabled"),
    { lazy: true },
  );
  return {
    tableOfContentProps,
    footerProps,
    breadcrumbProps,
    tableOfContentPopoverProps,
  };
}

export type { PartProps };
export { usePartProps };
