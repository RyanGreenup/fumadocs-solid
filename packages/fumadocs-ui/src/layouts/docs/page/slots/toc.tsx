import type { ComponentProps, JSX } from "@solidjs/web";

import { ChevronDown, Text } from "@lucide/solid";
import { Progress } from "@ui-sdk/solid/progress";
import {
  createEffect,
  createMemo,
  createSignal,
  dynamicComponent,
  For,
  omit,
  Show,
} from "solid-js";

import * as Base from "@/components/toc";
import * as TocBlock from "@/components/toc/block";
import * as TocClerk from "@/components/toc/clerk";
import * as TocDefault from "@/components/toc/default";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import { useTreePath } from "@/contexts/tree";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { useDocsLayout } from "../..";

const variants = { normal: TocDefault, clerk: TocClerk, block: TocBlock };

export type TOCProviderProps = Base.TOCProviderProps;
export const TOCProvider = Base.TOCProvider;

export type TOCProps = {
  container?: ComponentProps<"div">;
  header?: JSX.Element;
  footer?: JSX.Element;
} & (
  | { style?: "normal"; list?: TocDefault.TOCItemsProps }
  | { style: "clerk"; list?: TocClerk.TOCItemsProps }
  | { style: "block"; list?: TocBlock.TOCItemsProps }
);

export type TOCPopoverProps = TOCProps & {
  trigger?: ComponentProps<"button">;
  content?: ComponentProps<"div">;
};

function TOCList(
  props: Pick<TOCProps, "style" | "list"> & { onSelect?: () => void },
) {
  const variant = createMemo(() => variants[props.style ?? "normal"]);
  const List = dynamicComponent(() => variant().TOCItems);
  const Empty = dynamicComponent(() => variant().TOCEmpty);
  const Item = dynamicComponent(() => variant().TOCItem);

  return (
    <Base.TOCScrollArea class="ms-px">
      <List {...props.list}>
        <For each={Base.useTOCItems()} fallback={<Empty />}>
          {(item) => <Item item={item} onClick={props.onSelect} />}
        </For>
      </List>
    </Base.TOCScrollArea>
  );
}

export function TOC(props: TOCProps) {
  const layout = useDocsLayout();
  const header = createMemo(() => props.header, { lazy: true });
  const footer = createMemo(() => props.footer, { lazy: true });
  const chatOpen = createMemo(() => {
    const chat = layout.props.aiChat;
    return chat?.open && "panel" in chat;
  });
  return (
    <Show
      when={Base.useTOCItems().length > 0 || header() || footer()}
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
          "sticky top-(--fd-docs-row-1) h-[calc(var(--fd-docs-height)-var(--fd-docs-row-1))] flex flex-col [grid-area:toc] w-(--fd-toc-width) pt-12 pe-4 pb-2 xl:layout:[--fd-toc-width:268px] max-xl:hidden",
          "transition-[opacity,visibility] duration-300",
          chatOpen() && "invisible opacity-0",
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
        <TOCList style={props.style} list={props.list} />
        {footer()}
      </div>
    </Show>
  );
}

export function TOCPopover(props: TOCPopoverProps) {
  const layout = useDocsLayout();
  const [open, setOpen] = createSignal(false);
  let header!: HTMLElement;
  createEffect(open, (visible) => {
    if (!visible) return;
    const outside = (event: MouseEvent) => {
      if (!event.composedPath().includes(header)) setOpen(false);
    };
    window.addEventListener("click", outside);
    return () => window.removeEventListener("click", outside);
  });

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
        ref={header}
        role="none"
        class={cn(
          "border-b backdrop-blur-sm transition-colors",
          (!layout.isNavTransparent || open()) && "bg-fd-background/80",
          open() && "shadow-lg",
        )}
      >
        <PageTOCPopoverTrigger {...props.trigger} open={open()} />
        <CollapsibleContent
          data-toc-popover-content=""
          {...props.content}
          style={props.content?.style || undefined}
        >
          <div class="flex flex-col px-4 max-h-[50vh] md:px-6">
            {props.header}
            <TOCList
              style={props.style}
              list={props.list}
              onSelect={() => setOpen(false)}
            />
            {props.footer}
          </div>
        </CollapsibleContent>
      </header>
    </Collapsible>
  );
}

function PageTOCPopoverTrigger(
  props: ComponentProps<"button"> & { open: boolean },
) {
  const items = createMemo(() => Base.useItems());
  const selected = createMemo(() => items().find((item) => item.active));
  const showItem = createMemo(() => !!selected() && !props.open);
  const progress = createMemo(
    () =>
      (items().findLastIndex((item) => item.active) + 1) /
      Math.max(1, items().length),
  );
  const circumference = 2 * Math.PI * 7.5;

  return (
    <CollapsibleTrigger
      {...omit(props, "open", "children")}
      style={props.style || undefined}
      class={cn(
        "flex w-full h-10 items-center text-sm text-fd-muted-foreground gap-2.5 px-4 py-2.5 text-start focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fd-ring [&_svg]:size-4 md:px-6",
        props.class,
      )}
      data-toc-popover-trigger=""
    >
      <Progress
        aria-label={t("On this page")}
        render={(part) => <span {...part} />}
        value={progress()}
        max={1}
        class={cn("shrink-0", props.open && "text-fd-primary")}
      >
        <svg
          viewBox="0 0 18 18"
          aria-hidden="true"
          style={{ width: "18px", height: "18px" }}
        >
          <circle
            cx="9"
            cy="9"
            r="7.5"
            fill="none"
            stroke-width="1.5"
            class="stroke-current/25"
          />
          <circle
            cx="9"
            cy="9"
            r="7.5"
            fill="none"
            stroke-width="1.5"
            stroke="currentColor"
            stroke-dasharray={String(circumference)}
            stroke-dashoffset={String(circumference * (1 - progress()))}
            stroke-linecap="round"
            transform="rotate(-90 9 9)"
            class="transition-all"
          />
        </svg>
      </Progress>
      <span class="grid flex-1 *:my-auto *:row-start-1 *:col-start-1">
        <span
          class={cn(
            "truncate transition-[opacity,translate,color]",
            props.open && "text-fd-foreground",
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
          {selected()?.original.title as JSX.Element}
        </span>
      </span>
      <ChevronDown
        class={cn(
          "shrink-0 transition-transform mx-0.5",
          props.open && "rotate-180",
        )}
      />
    </CollapsibleTrigger>
  );
}
