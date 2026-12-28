import type { ComponentProps, JSX } from "@solidjs/web";

import { ChevronDownIcon, TextIcon } from "@lucide/solid";
import { Popover, PopoverContent, PopoverTrigger } from "@ui-sdk/solid/popover";
import { createMemo, createSignal, Show } from "solid-js";

import { useTOCItems, useTOCSelector } from "@/components/toc";
import * as TocBlock from "@/components/toc/block";
import * as TocClerk from "@/components/toc/clerk";
import * as TocDefault from "@/components/toc/default";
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
} from "@/layouts/notebook/page/toc-parts";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { useSpaciousLayout } from "../..";

export { TOCProvider, type TOCProviderProps } from "@/components/toc";

type TOCStyle =
  | { style?: "block"; list?: TocBlock.TOCItemsProps }
  | { style: "normal"; list?: TocDefault.TOCItemsProps }
  | { style: "clerk"; list?: TocClerk.TOCItemsProps };

type TOCContent = {
  /**
   * Custom content in TOC container, before the main TOC
   */
  header?: JSX.Element;
  /**
   * Custom content in TOC container, after the main TOC
   */
  footer?: JSX.Element;
} & TOCStyle;

export type TOCProps = TOCContent & { container?: ComponentProps<"div"> };

export function TOC(props: TOCProps) {
  const layout = useSpaciousLayout();
  const header = createMemo(() => props.header, { lazy: true });
  const footer = createMemo(() => props.footer, { lazy: true });
  return (
    <Show when={useTOCItems().length > 0 || header() || footer()}>
      <div
        id="nd-toc"
        role="navigation"
        aria-labelledby="toc-title"
        {...props.container}
        class={cn(
          "sticky top-(--fd-docs-row-3) flex flex-col shrink-0 w-(--fd-toc-width) h-[calc(var(--fd-docs-height)-var(--fd-docs-row-3))] ps-16 pt-8 pb-4 overflow-clip *:min-w-[calc(var(--fd-toc-width)---spacing(16))] layout:[--fd-toc-width:--spacing(76)] transition-[width,padding,opacity,visibility] duration-300 ease-in-out motion-reduce:transition-none max-md:hidden",
          // collapse along with AI chat
          layout.props.aiChat?.open && "panel" in layout.props.aiChat
            ? "invisible w-0 ps-0 opacity-0"
            : // not animated, container queries may resolve after the initial render
              "@max-5xl:invisible @max-5xl:w-0 @max-5xl:ps-0 @max-5xl:opacity-0 @max-5xl:transition-none",
          props.container?.class,
        )}
      >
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
      </div>
    </Show>
  );
}

export type TOCDropdownProps = TOCContent & {
  trigger?: ComponentProps<"button">;
  content?: ComponentProps<"div">;
};

export type TOCPopoverProps = TOCDropdownProps & {
  container?: ComponentProps<"div">;
};

/** the TOC bar for mobile */
export function TOCPopover(props: TOCPopoverProps) {
  const { open, setOpen, ref } = createTOCPopover();
  return (
    <Collapsible
      open={open()}
      onOpenChange={setOpen}
      role="navigation"
      aria-label={t("On this page")}
      {...props.container}
      style={props.container?.style || undefined}
      class={cn(
        "max-md:layout:[--fd-toc-popover-height:--spacing(10)]",
        props.container?.class,
      )}
    >
      <header
        ref={ref}
        // not the page banner
        role="none"
        class="bg-fd-card"
      >
        <CollapsibleTrigger
          {...props.trigger}
          style={props.trigger?.style || undefined}
          class={cn(
            "flex w-full h-10 items-center gap-2.5 px-4 text-start text-sm text-fd-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fd-ring",
            props.trigger?.class,
          )}
        >
          <TOCProgress
            size={18}
            class={cn("shrink-0", open() && "text-fd-primary")}
          />
          <ActiveHeading
            fallback={
              (useTreePath().at(-1)?.name as JSX.Element) ?? t("On this page")
            }
            class={cn(
              "flex-1 transition-colors",
              open() && "text-fd-foreground",
            )}
          />
          <ChevronDownIcon
            class={cn(
              "size-4 shrink-0 mx-0.5 transition-transform",
              open() && "rotate-180",
            )}
          />
        </CollapsibleTrigger>
        <CollapsibleContent
          {...props.content}
          style={props.content?.style || undefined}
        >
          <div class="flex flex-col px-4 max-h-[50vh]">
            {props.header}
            <TOCList
              {...props}
              style={props.style ?? "block"}
              onSelect={() => setOpen(false)}
            />
            {props.footer}
          </div>
        </CollapsibleContent>
      </header>
    </Collapsible>
  );
}

/** the TOC dropdown for page header */
export function TOCDropdown(props: TOCDropdownProps) {
  const [open, setOpen] = createSignal(false);
  return (
    <Popover open={open()} onOpenChange={setOpen}>
      <PopoverTrigger
        {...props.trigger}
        disabled={props.trigger?.disabled === "" || props.trigger?.disabled}
        style={props.trigger?.style || undefined}
        class={cn(
          "flex items-center gap-2 min-w-0 h-8 px-1.5 -mx-1.5 rounded-lg text-start text-sm transition-colors",
          open()
            ? "bg-fd-accent text-fd-accent-foreground"
            : "text-fd-muted-foreground hover:bg-fd-accent/60 hover:text-fd-accent-foreground",
          props.trigger?.class,
        )}
      >
        <TOCProgress class="shrink-0" />
        <ActiveHeading
          fallback={t("On this page")}
          activeClassName="text-fd-foreground"
        />
        <ChevronDownIcon
          class={cn(
            "size-3.5 shrink-0 transition-transform",
            open() && "rotate-180",
          )}
        />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={8}
        {...props.content}
        style={props.content?.style || undefined}
        class={cn(
          "z-50 flex flex-col w-88 max-w-(--available-width) max-h-[min(28rem,var(--available-height))] p-3 rounded-2xl border bg-fd-popover text-fd-popover-foreground shadow-xl outline-hidden origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] data-starting-style:opacity-0 data-starting-style:scale-95 data-ending-style:opacity-0 data-ending-style:scale-95 motion-reduce:transition-none",
          props.content?.class,
        )}
      >
        {props.header}
        <TOCList
          {...props}
          style={props.style ?? "block"}
          class="py-1"
          onSelect={() => setOpen(false)}
        />
        {props.footer}
      </PopoverContent>
    </Popover>
  );
}

function ActiveHeading(props: {
  fallback: JSX.Element;
  class?: string;
  activeClassName?: string;
}) {
  const active = createMemo(() =>
    useTOCSelector((items) => items.find((item) => item.active)?.original),
  );
  const shown = createMemo<{ item: ReturnType<typeof active>; roll: number }>(
    (previous) => {
      const item = active();
      const items = useTOCItems();
      const roll =
        !previous || items.indexOf(item!) >= items.indexOf(previous.item!)
          ? 1
          : -1;
      return { item, roll };
    },
  );

  return (
    <span
      class={cn(
        "flex min-w-0 overflow-hidden",
        active() && props.activeClassName,
        props.class,
      )}
    >
      <Show when={shown()} keyed>
        {(entry) => (
          <span
            class="truncate motion-safe:animate-fd-roll-in"
            style={{ "--fd-roll": entry.roll }}
          >
            {entry.item ? (entry.item.title as JSX.Element) : props.fallback}
          </span>
        )}
      </Show>
    </span>
  );
}
