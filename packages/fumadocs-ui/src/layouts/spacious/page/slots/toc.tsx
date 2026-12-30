import type { ComponentProps, JSX } from "@solidjs/web";

import { TextIcon } from "@lucide/solid";
import { createMemo, Show } from "solid-js";

import { useTOCItems } from "@/components/toc";
import { TOCList } from "@/layouts/notebook/page/toc-parts";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import type { TOCContent } from "../toc-types";

import { useSpaciousLayout } from "../..";

type TOCProps = TOCContent & { container?: ComponentProps<"div"> };

/** The table of contents beside the page. */
function TOC(props: TOCProps): JSX.Element {
  const layout = useSpaciousLayout();
  const header = createMemo(() => props.header, { lazy: true });
  const footer = createMemo(() => props.footer, { lazy: true });
  return (
    <Show
      when={useTOCItems().length > 0 || Boolean(header()) || Boolean(footer())}
    >
      <div
        id="nd-toc"
        {...props.container}
        class={cn(
          "sticky top-(--fd-docs-row-3) flex flex-col shrink-0 w-(--fd-toc-width) h-[calc(var(--fd-docs-height)-var(--fd-docs-row-3))] ps-16 pt-8 pb-4 overflow-clip *:min-w-[calc(var(--fd-toc-width)---spacing(16))] layout:[--fd-toc-width:--spacing(76)] transition-[width,padding,opacity,visibility] duration-300 ease-in-out motion-reduce:transition-none max-md:hidden",
          // collapse along with AI chat
          layout.props.aiChat?.open === true && "panel" in layout.props.aiChat
            ? "invisible w-0 ps-0 opacity-0"
            : // not animated, container queries may resolve after the initial render
              "@max-5xl:invisible @max-5xl:w-0 @max-5xl:ps-0 @max-5xl:opacity-0 @max-5xl:transition-none",
          props.container?.class,
        )}
      >
        <nav aria-labelledby="toc-title" class="flex flex-col flex-1 min-h-0">
          {header()}
          <h3
            id="toc-title"
            class="inline-flex items-center gap-1.5 text-sm text-fd-muted-foreground"
          >
            <TextIcon class="size-4" />
            {t("On this page")}
          </h3>
          <TOCList {...props} style={props.style ?? "block"} />
          {footer()}
        </nav>
      </div>
    </Show>
  );
}

export type { TOCProps };
export { TOC };
export { TOCProvider, type TOCProviderProps } from "@/components/toc";
export type { TOCPopoverProps } from "../toc-popover";
export { TOCPopover } from "../toc-popover";
export type { TOCDropdownProps } from "../toc-dropdown";
export { TOCDropdown } from "../toc-dropdown";
