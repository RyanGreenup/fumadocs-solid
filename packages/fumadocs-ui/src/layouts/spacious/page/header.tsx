import type { JSX } from "@solidjs/web";

import { dynamic } from "@solidjs/web";
import { createMemo, Show } from "solid-js";

import { cn } from "@/utils/cn";

import type { DocsPageProps } from "./index";
import type { PartProps } from "./part-props";

import { useSpaciousLayout } from "..";
import { useDocsPage } from "./context";
import { ExpandSidebar } from "./expand-sidebar";
import { useBreadcrumbItems } from "./slots/breadcrumb";

/** The bar above the page on wider screens. */
function PageHeader(props: {
  parts: PartProps;
  breadcrumb: DocsPageProps["breadcrumb"];
  tocEnabled: boolean;
  popoverEnabled: boolean;
}): JSX.Element {
  const { slots } = useDocsPage();
  const layout = useSpaciousLayout();
  const Dropdown = dynamic(() => slots.toc.dropdown);
  const PageBreadcrumb = dynamic(() => slots.breadcrumb);
  const Actions = dynamic(() => layout.slots.actions);
  const hasFolders = createMemo(
    () =>
      props.breadcrumb?.enabled !== false &&
      useBreadcrumbItems(props.breadcrumb).length > 0,
  );

  return (
    <header
      class={cn(
        "sticky top-[calc(var(--fd-banner-height,0px)+--spacing(2)+1px)] z-10 flex items-center gap-1.5 h-(--fd-header-height) ps-6 pe-4 bg-linear-to-b from-fd-background to-transparent pointer-events-none *:pointer-events-auto max-md:hidden",
        // the panel's frame stays in view while the window scrolls: its border is drawn on the background over the page, its outer shadow covers the page outside of it
        "before:absolute before:-inset-x-px before:-top-px before:h-[calc(var(--fd-layout-height)---spacing(4))] before:rounded-2xl before:shadow-[inset_0_0_0_1px_var(--color-fd-border),inset_0_0_0_1px_var(--color-fd-background),var(--shadow-sm),0_0_0_--spacing(4)_var(--color-fd-card)]",
        // shorter fade for an empty header start
        hasFolders() || props.popoverEnabled ? "from-50%" : "to-40%",
      )}
    >
      <ExpandSidebar />
      <Show when={props.breadcrumb?.enabled !== false}>
        <PageBreadcrumb {...props.parts.breadcrumbProps()} />
      </Show>
      <Show when={props.popoverEnabled}>
        <div
          class={cn(
            "flex items-center gap-1.5 min-w-0 transition-[opacity,visibility] duration-300 motion-reduce:transition-none",
            // in place of the hidden TOC
            props.tocEnabled &&
              !(
                layout.props.aiChat?.open === true &&
                "panel" in layout.props.aiChat
              ) &&
              "invisible opacity-0 @max-5xl:visible @max-5xl:opacity-100 @max-5xl:transition-none",
          )}
        >
          <Show when={hasFolders()}>
            <span class="text-sm text-fd-muted-foreground/50">/</span>
          </Show>
          <Dropdown {...props.parts.tableOfContentPopoverProps()} />
        </div>
      </Show>
      <Actions class="ms-auto" />
    </header>
  );
}

export { PageHeader };
