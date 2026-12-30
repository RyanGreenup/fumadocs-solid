import type { JSX } from "@solidjs/web";
import type { TOCItemType } from "fumadocs-core/toc";
import type { Component } from "solid-js";

import { createMemo, omit, Show } from "solid-js";

import { cn } from "@/utils/cn";
import { solidNode } from "@/utils/solid-node";

import type { TOCItemProps } from ".";

import { TOCItem as BaseItem, useTOCItems } from ".";
import { stepOf } from "./toc";

type ItemProps = Omit<TOCItemProps, "href"> & { item: TOCItemType };

type Variant = "default" | "clerk" | "block";

/** How many levels an item is indented. Headings below level 4 share the last one. */
function indentOf(depth: number): number {
  return Math.min(Math.max(depth - 2, 0), 2);
}

/** The distance from the start of the list to the line beside an item. */
function lineOffset(depth: number, variant: Variant): number {
  return 8 + indentOf(depth) * (variant === "clerk" ? 12 : 8);
}

/** The line beside an item, which bends to meet the items around it. */
function ItemLine(props: {
  item: TOCItemType;
  previous: TOCItemType | undefined;
  next: TOCItemType | undefined;
  variant: Variant;
}): JSX.Element {
  const offset = (item: TOCItemType | undefined): number =>
    lineOffset((item ?? props.item).depth, props.variant);
  const l0 = (): number => offset(props.previous);
  const l1 = (): number => offset(props.item);
  const l2 = (): number => offset(props.next);
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      class={cn(
        "absolute -top-1.5 inset-s-0 bottom-0 h-[calc(100%+--spacing(1.5))] -z-1 rtl:-scale-x-100",
        l1() !== l2() && "h-full bottom-1.5",
      )}
      style={{ width: `${Math.max(l0(), l1()) + 9}px` }}
    >
      <Show when={l0() !== l1()}>
        <path
          d={
            props.variant === "clerk"
              ? `M ${l0() + 0.5} 0 L ${l0() + 0.5} 0 ${l1() + 0.5} 12`
              : `M ${l0() + 0.5} 0 C ${l0() + 0.5} 8 ${l1() + 0.5} 4 ${l1() + 0.5} 12`
          }
          stroke="black"
          stroke-width="1"
          fill="none"
          class="stroke-fd-foreground/10"
        />
      </Show>
      <line
        x1={l1() + 0.5}
        y1={l0() === l1() ? "6" : "12"}
        x2={l1() + 0.5}
        y2="100%"
        stroke-width="1"
        class="stroke-fd-foreground/10"
      />
      <Show when={stepOf(props.item) !== undefined}>
        <g transform={`translate(${l1() + 0.5}, ${l1() === l2() ? "3" : "6"})`}>
          <circle cx="0" cy="50%" r="8" class="fill-fd-muted" />
          <text
            x="0"
            y="50%"
            text-anchor="middle"
            alignment-baseline="central"
            dominant-baseline="middle"
            class="fill-fd-muted-foreground font-medium text-xs leading-none font-mono rtl:-scale-x-100"
          >
            {stepOf(props.item)}
          </text>
        </g>
      </Show>
    </svg>
  );
}

const blockClass =
  "group prose relative py-1 pe-2 text-[0.8125rem]/5 scroll-m-4 text-fd-muted-foreground hover:text-fd-accent-foreground transition-colors wrap-anywhere data-[active=true]:text-fd-primary";
const lineClass =
  "prose prose-sm relative py-1.5 scroll-m-4 text-fd-muted-foreground hover:text-fd-accent-foreground transition-colors wrap-anywhere data-[active=true]:text-fd-primary";

/** Creates the item component of a table of contents style. */
function createItem(variant: Variant): Component<ItemProps> {
  const block = variant === "block";
  return function TOCItem(props: ItemProps): JSX.Element {
    const around = createMemo(() => {
      const items = useTOCItems();
      const index = items.indexOf(props.item);
      return {
        previous: items[index - 1],
        next: items.at(index + 1),
        isFirst: index === 0,
        isLast: index === items.length - 1,
      };
    });
    const step = (): number | undefined => stepOf(props.item);

    const rest = omit(props, "item", "children", "class", "style");
    return (
      <BaseItem
        href={props.item.url}
        {...rest}
        class={(state) =>
          cn(
            block ? blockClass : lineClass,
            !block && around().isFirst && "pt-0",
            !block && around().isLast && "pb-0",
            typeof props.class === "function"
              ? props.class(state)
              : props.class,
          )
        }
        style={(state) => {
          const style =
            typeof props.style === "function"
              ? props.style(state)
              : props.style;
          const padding = `${(block ? 8 : 20) + indentOf(props.item.depth) * 12}px`;
          return typeof style === "string"
            ? `padding-inline-start:${padding};${style}`
            : { "padding-inline-start": padding, ...style };
        }}
      >
        <Show when={!block}>
          <ItemLine
            item={props.item}
            previous={around().previous}
            next={around().next}
            variant={variant}
          />
        </Show>
        <Show when={block && step() !== undefined}>
          <span class="inline-flex size-4 me-1.5 items-center justify-center rounded-full align-text-bottom bg-fd-muted text-fd-muted-foreground font-mono font-medium text-[10px] transition-colors group-data-[active=true]:bg-fd-primary group-data-[active=true]:text-fd-primary-foreground">
            {step()}
          </span>
        </Show>
        {solidNode(props.item.title)}
      </BaseItem>
    );
  };
}

export type { ItemProps, Variant };
export { lineOffset, createItem };
