import type { JSX } from "@solidjs/web";

import { Text } from "@lucide/solid";
import { createMemo, Show } from "solid-js";

import { useTOCItems } from "@/components/toc";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import type { TOCContent } from "../../../notebook/page/toc-parts";

import { useDocsLayout } from "../..";
import { TOCList } from "../../../notebook/page/toc-parts";

type TOCProps = TOCContent;

/** The table of contents beside the page. */
function TOC(props: TOCProps): JSX.Element {
  const layout = useDocsLayout();
  const header = createMemo(() => props.header, { lazy: true });
  const footer = createMemo(() => props.footer, { lazy: true });
  const chatOpen = createMemo(() => {
    const chat = layout.props.aiChat;
    return chat?.open === true && "panel" in chat;
  });
  return (
    <Show
      when={useTOCItems().length > 0 || Boolean(header()) || Boolean(footer())}
      fallback={
        <div
          id="nd-toc-placeholder"
          class="hidden xl:layout:[--fd-toc-width:268px]"
        />
      }
    >
      <div
        id="nd-toc"
        {...props.container}
        class={cn(
          "sticky top-(--fd-docs-row-1) h-[calc(var(--fd-docs-height)-var(--fd-docs-row-1))] flex flex-col [grid-area:toc] w-(--fd-toc-width) pt-12 pe-4 pb-2 xl:layout:[--fd-toc-width:268px] max-xl:hidden",
          "transition-[opacity,visibility] duration-300",
          chatOpen() && "invisible opacity-0",
          props.container?.class,
        )}
      >
        <nav aria-labelledby="toc-title" class="flex flex-col flex-1 min-h-0">
          {header()}
          <h3
            id="toc-title"
            class="inline-flex items-center gap-1.5 text-sm text-fd-muted-foreground"
          >
            <Text class="size-4" />
            {t("On this page")}
          </h3>
          <TOCList {...props} class="ms-px" />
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
