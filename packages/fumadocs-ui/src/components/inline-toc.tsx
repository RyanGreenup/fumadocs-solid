import type { ComponentProps, JSX } from "@solidjs/web";
import type { TOCItemType } from "fumadocs-core/toc";

import { ChevronDown } from "@lucide/solid";
import { For, omit } from "solid-js";

import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./ui/collapsible";

export interface InlineTocProps extends Omit<
  ComponentProps<typeof Collapsible>,
  "children"
> {
  children?: JSX.Element;
  items: TOCItemType[];
}

export function InlineTOC(props: InlineTocProps) {
  return (
    <Collapsible
      {...omit(props, "items", "children")}
      class={(state) =>
        cn(
          "not-prose rounded-lg border bg-fd-card text-fd-card-foreground",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    >
      <CollapsibleTrigger class="group inline-flex w-full items-center justify-between px-4 py-2.5 font-medium">
        {props.children ?? t("Table of Contents")}
        <ChevronDown class="size-4 transition-transform duration-200 group-data-open:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div class="flex flex-col p-4 pt-0 text-sm text-fd-muted-foreground">
          <For each={props.items}>
            {(item) => (
              <a
                href={item.url}
                class="border-s py-1.5 hover:text-fd-accent-foreground"
                style={{
                  "padding-inline-start": `${12 * Math.max(item.depth - 1, 0)}px`,
                }}
              >
                {item.title as JSX.Element}
              </a>
            )}
          </For>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
