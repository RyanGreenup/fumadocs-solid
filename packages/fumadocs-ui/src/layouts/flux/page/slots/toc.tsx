import { ChevronDown } from "@lucide/solid";
import { type JSX, Portal } from "@solidjs/web";
import { createMemo, createSignal, For, onSettled, Show } from "solid-js";

import { useItems, useTOCItems } from "@/components/toc";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useTreePath } from "@/contexts/tree";
import {
  createTOCPopover,
  TOCList,
  TOCProgress,
  type TOCPopoverOptions,
} from "@/layouts/notebook/page/toc-parts";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

export { TOCProvider, type TOCProviderProps } from "@/components/toc";
export type TOCProps = TOCPopoverOptions;

export function TOC(props: TOCProps) {
  const [container, setContainer] = createSignal<HTMLElement | null>(null);
  const header = createMemo(() => props.header, { lazy: true });
  const footer = createMemo(() => props.footer, { lazy: true });
  onSettled(() => {
    setContainer(document.getElementById("flux-layout-slot"));
  });

  return (
    <Show when={container()} keyed>
      {(target) => (
        <Show when={useTOCItems().length > 0 || header() || footer()}>
          <Portal mount={target}>
            <TOCPanel {...props} header={header()} footer={footer()} />
          </Portal>
        </Show>
      )}
    </Show>
  );
}

function TOCPanel(props: TOCProps) {
  const { open, setOpen, ref } = createTOCPopover();
  const page = createMemo(() => useTreePath().at(-1));
  const current = createMemo(() =>
    open() ? -1 : useItems().findIndex((item) => item.active),
  );
  return (
    <Collapsible
      open={open()}
      onOpenChange={setOpen}
      data-toc-popover=""
      role="navigation"
      aria-label={t("On this page")}
      {...props.container}
      style={props.container?.style || undefined}
      class={cn("relative h-9 animate-fd-fade-in", props.container?.class)}
    >
      <header
        ref={ref}
        role="none"
        class={cn(
          "absolute w-full bottom-0 border rounded-xl transition-colors bg-fd-secondary text-fd-secondary-foreground backdrop-blur-sm",
          open() && "shadow-lg bg-fd-popover/80 text-fd-popover-foreground",
        )}
      >
        <CollapsibleContent
          data-toc-popover-content=""
          {...props.content}
          style={props.content?.style || undefined}
        >
          <div class="flex flex-col px-2 max-h-[50vh]">
            {props.header}
            <TOCList {...props} class="ms-px" />
            {props.footer}
          </div>
        </CollapsibleContent>
        <CollapsibleTrigger
          data-toc-popover-trigger=""
          {...props.trigger}
          style={props.trigger?.style || undefined}
          class={cn(
            "flex w-full h-8.5 items-center text-sm text-fd-muted-foreground gap-2.5 px-2 text-start focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fd-ring [&_svg]:size-4",
            props.trigger?.class,
          )}
        >
          <TOCProgress
            size={18}
            class={cn("shrink-0", open() && "text-fd-primary")}
          />
          <span
            class={cn("grid flex-1", open() && "text-fd-popover-foreground")}
          >
            <span class={labelClass(-1, current())}>
              {(page()?.name as JSX.Element) ?? t("On this page")}
            </span>
            <For each={useTOCItems()}>
              {(item, i) => (
                <span class={labelClass(i(), current())}>
                  {item.title as JSX.Element}
                </span>
              )}
            </For>
          </span>
          <ChevronDown
            class={cn("shrink-0 transition-transform", open() && "rotate-180")}
          />
        </CollapsibleTrigger>
      </header>
    </Collapsible>
  );
}

/** every label stays mounted, the current one waits for the others to leave */
function labelClass(index: number, current: number): string {
  return cn(
    "col-start-1 row-start-1 truncate transition-[translate,opacity,visibility] duration-100 ease-out motion-reduce:transition-none",
    // a literal `translate`, Safari ignores the variables of Tailwind's `translate-*` in `@starting-style`
    "starting:[translate:0_--spacing(2.5)] starting:opacity-0",
    index === current ? "delay-100" : "invisible opacity-0",
    index < current && "-translate-y-2.5",
    index > current && "translate-y-2.5",
  );
}
