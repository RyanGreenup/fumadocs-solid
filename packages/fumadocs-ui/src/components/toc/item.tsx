import type { JSX } from "@solidjs/web";
import type { TOCItemType } from "fumadocs-core/toc";

import { createMemo, omit, Show } from "solid-js";

import { cn } from "@/utils/cn";

import { TOCItem as BaseItem, type TOCItemProps, useTOCItems } from ".";

export type ItemProps = Omit<TOCItemProps, "href"> & { item: TOCItemType };

type Variant = "default" | "clerk" | "block";

export function lineOffset(depth: number, variant: Variant) {
  const step = variant === "clerk" ? 12 : 8;
  return 8 + (depth <= 2 ? 0 : depth === 3 ? step : step * 2);
}

export function createItem(variant: Variant) {
  const block = variant === "block";
  return function TOCItem(props: ItemProps) {
    const position = createMemo(() => {
      if (block) return;
      const item = props.item;
      const items = useTOCItems();
      const index = items.indexOf(item);
      const l1 = lineOffset(item.depth, variant);
      const l0 = lineOffset(items[index - 1]?.depth ?? item.depth, variant);
      const l2 = lineOffset(items[index + 1]?.depth ?? item.depth, variant);
      return {
        first: index === 0,
        last: index === items.length - 1,
        svg: (
          <svg
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            class={cn(
              "absolute -top-1.5 inset-s-0 bottom-0 h-[calc(100%+--spacing(1.5))] -z-1 rtl:-scale-x-100",
              l1 !== l2 && "h-full bottom-1.5",
            )}
            style={{ width: `${Math.max(l0, l1) + 9}px` }}
          >
            {l0 !== l1 && (
              <path
                d={
                  variant === "clerk"
                    ? `M ${l0 + 0.5} 0 L ${l0 + 0.5} 0 ${l1 + 0.5} 12`
                    : `M ${l0 + 0.5} 0 C ${l0 + 0.5} 8 ${l1 + 0.5} 4 ${l1 + 0.5} 12`
                }
                stroke="black"
                stroke-width="1"
                fill="none"
                class="stroke-fd-foreground/10"
              />
            )}
            <line
              x1={l1 + 0.5}
              y1={l0 === l1 ? "6" : "12"}
              x2={l1 + 0.5}
              y2="100%"
              stroke-width="1"
              class="stroke-fd-foreground/10"
            />
            <Show when={item._step !== undefined}>
              <g transform={`translate(${l1 + 0.5}, ${l1 === l2 ? "3" : "6"})`}>
                <circle cx="0" cy="50%" r="8" class="fill-fd-muted" />
                <text
                  x="0"
                  y="50%"
                  text-anchor="middle"
                  alignment-baseline="central"
                  dominant-baseline="middle"
                  class="fill-fd-muted-foreground font-medium text-xs leading-none font-mono rtl:-scale-x-100"
                >
                  {item._step}
                </text>
              </g>
            </Show>
          </svg>
        ),
      };
    });

    return (
      <BaseItem
        href={props.item.url}
        {...omit(props, "item", "children", "class", "style")}
        class={(state) =>
          cn(
            block
              ? "group prose relative py-1 pe-2 text-[0.8125rem]/5 scroll-m-4 text-fd-muted-foreground hover:text-fd-accent-foreground transition-colors wrap-anywhere data-[active=true]:text-fd-primary"
              : "prose prose-sm relative py-1.5 scroll-m-4 text-fd-muted-foreground hover:text-fd-accent-foreground transition-colors wrap-anywhere data-[active=true]:text-fd-primary",
            position()?.first && "pt-0",
            position()?.last && "pb-0",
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
          const depth = props.item.depth;
          const padding = `${(block ? 8 : 20) + (depth <= 2 ? 0 : depth === 3 ? 12 : 24)}px`;
          return typeof style === "string"
            ? `padding-inline-start:${padding};${style}`
            : { "padding-inline-start": padding, ...style };
        }}
      >
        {position()?.svg}
        <Show when={block && props.item._step !== undefined}>
          <span class="inline-flex size-4 me-1.5 items-center justify-center rounded-full align-text-bottom bg-fd-muted text-fd-muted-foreground font-mono font-medium text-[10px] transition-colors group-data-[active=true]:bg-fd-primary group-data-[active=true]:text-fd-primary-foreground">
            {props.item._step}
          </span>
        </Show>
        {props.item.title as JSX.Element}
      </BaseItem>
    );
  };
}
