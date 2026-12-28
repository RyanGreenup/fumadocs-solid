import type { JSX } from "@solidjs/web";

import { ChevronDown, Text } from "@lucide/solid";
import { createMemo, Show } from "solid-js";

import { useTOCItems, useTOCSelector } from "@/components/toc";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useTreePath } from "@/contexts/tree";
import { useNotebookLayout } from "@/layouts/notebook/client";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import {
  createTOCPopover,
  TOCList,
  TOCProgress,
  type TOCContent,
  type TOCPopoverOptions,
} from "../toc-parts";

export { TOCProvider, type TOCProviderProps } from "@/components/toc";
export type TOCProps = TOCContent;
export type TOCPopoverProps = TOCPopoverOptions;

export function TOC(props: TOCProps) {
  const layout = useNotebookLayout();
  const header = createMemo(() => props.header, { lazy: true });
  const footer = createMemo(() => props.footer, { lazy: true });
  return (
    <Show
      when={useTOCItems().length > 0 || header() || footer()}
      fallback={
        <div
          id="nd-toc-placeholder"
          class="hidden xl:layout:[--fd-toc-width:268px]"
        />
      }
    >
      <div
        id="nd-toc"
        role="navigation"
        aria-labelledby="toc-title"
        {...props.container}
        class={cn(
          "sticky top-(--fd-docs-row-3) [grid-area:toc] h-[calc(var(--fd-docs-height)-var(--fd-docs-row-3))] flex flex-col w-(--fd-toc-width) pt-12 pe-4 pb-2 xl:layout:[--fd-toc-width:268px] max-xl:hidden",
          "transition-[opacity,visibility] duration-300",
          layout.props.aiChat?.open &&
            "panel" in layout.props.aiChat &&
            "invisible opacity-0",
          props.container?.class,
        )}
      >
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
      </div>
    </Show>
  );
}

export function TOCPopover(props: TOCPopoverProps) {
  const layout = useNotebookLayout();
  const { open, setOpen, ref } = createTOCPopover();
  const heading = createMemo(() =>
    useTOCSelector((items) => items.find((item) => item.active)?.original),
  );
  const showItem = () => heading() && !open();
  return (
    <Collapsible
      open={open()}
      onOpenChange={setOpen}
      data-toc-popover=""
      role="navigation"
      aria-label={t("On this page")}
      {...props.container}
      style={props.container?.style || undefined}
      class={cn(
        "sticky top-(--fd-docs-row-2) z-10 [grid-area:toc-popover] h-(--fd-toc-popover-height) xl:hidden max-xl:layout:[--fd-toc-popover-height:--spacing(10)]",
        props.container?.class,
      )}
    >
      <header
        ref={ref}
        role="none"
        class={cn(
          "border-b backdrop-blur-sm transition-colors",
          (!layout.isNavTransparent || open()) && "bg-fd-background/80",
          open() && "shadow-lg",
        )}
      >
        <CollapsibleTrigger
          data-toc-popover-trigger=""
          {...props.trigger}
          style={props.trigger?.style || undefined}
          class={cn(
            "flex w-full h-10 items-center text-sm text-fd-muted-foreground gap-2.5 px-4 py-2.5 text-start focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fd-ring [&_svg]:size-4 md:px-6",
            props.trigger?.class,
          )}
        >
          <TOCProgress
            size={18}
            class={cn("shrink-0", open() && "text-fd-primary")}
          />
          <span class="grid flex-1 *:my-auto *:row-start-1 *:col-start-1">
            <span
              class={cn(
                "truncate transition-[opacity,translate,color]",
                open() && "text-fd-foreground",
                showItem() && "opacity-0 -translate-y-full pointer-events-none",
              )}
            >
              {(useTreePath().at(-1)?.name as JSX.Element) ?? t("On this page")}
            </span>
            <span
              class={cn(
                "truncate transition-[opacity,translate]",
                !showItem() && "opacity-0 translate-y-full pointer-events-none",
              )}
            >
              {heading()?.title as JSX.Element}
            </span>
          </span>
          <ChevronDown
            class={cn(
              "shrink-0 transition-transform mx-0.5",
              open() && "rotate-180",
            )}
          />
        </CollapsibleTrigger>
        <CollapsibleContent
          data-toc-popover-content=""
          {...props.content}
          style={props.content?.style || undefined}
        >
          <div class="flex flex-col px-4 max-h-[50vh] md:px-6">
            {props.header}
            <TOCList {...props} class="ms-px" onSelect={() => setOpen(false)} />
            {props.footer}
          </div>
        </CollapsibleContent>
      </header>
    </Collapsible>
  );
}
