import type { ComponentProps } from "@solidjs/web";

import { ChevronsUpDown } from "@lucide/solid";
import { createMemo, createSignal, For, omit, Show } from "solid-js";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useTabsGroups, useTreePath } from "@/contexts/tree";
import { Link, usePathname } from "@/framework";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { type LayoutTab, isLayoutTabActive } from "../shared";

export function LayoutTabsDropdown(
  props: {
    tabs: LayoutTab[];
    size?: "default" | "lg";
  } & ComponentProps<typeof PopoverTrigger>,
) {
  const [open, setOpen] = createSignal(false);
  const pathname = usePathname();
  const tabs = createMemo(
    () =>
      useTabsGroups(props.tabs).findLast(
        (group) => typeof group.active?.root !== "string",
      )?.options,
  );
  const selected = createMemo(() => {
    const path = useTreePath();
    return (
      tabs()?.findLastIndex((item) =>
        isLayoutTabActive(item, path, pathname()),
      ) ?? -1
    );
  });
  const current = () => tabs()?.[selected()];
  return (
    <Show when={tabs()?.length}>
      <Popover open={open()} onOpenChange={setOpen}>
        <PopoverTrigger
          {...omit(props, "tabs", "size", "class")}
          class={(state) =>
            cn(
              "inline-flex items-center gap-2 text-sm font-medium rounded-full transition-colors [&_svg]:size-4 hover:bg-fd-accent data-open:bg-fd-accent",
              props.size === "lg" && "text-[0.9375rem]",
              typeof props.class === "function"
                ? props.class(state)
                : props.class,
            )
          }
        >
          <Show
            when={current()}
            fallback={
              <span class="text-fd-muted-foreground truncate">
                {t("Layout Tab", { note: "layout tab trigger" })}
              </span>
            }
          >
            {(tab) => (
              <>
                {tab().icon}
                <span class="truncate">{tab().title}</span>
              </>
            )}
          </Show>
          <ChevronsUpDown
            class={cn(
              "ms-auto shrink-0 text-fd-muted-foreground",
              props.size === "lg" ? "size-4!" : "size-3.5!",
            )}
          />
        </PopoverTrigger>
        <PopoverContent class="flex flex-col p-1 rounded-xl" align="start">
          <For each={tabs()}>
            {(tab, i) => (
              <Show when={!tab.unlisted || i() === selected()}>
                <Link
                  href={tab.url}
                  class={cn(
                    "text-sm px-2 py-1.5 rounded-lg",
                    i() === selected()
                      ? "bg-fd-primary/10 text-fd-primary"
                      : "hover:bg-fd-accent hover:text-fd-accent-foreground",
                  )}
                  onClick={() => setOpen(false)}
                >
                  <div class="font-medium inline-flex items-center gap-2 [&_svg]:size-4">
                    {tab.icon}
                    {tab.title}
                  </div>
                  <p
                    class={cn(
                      "mt-1 text-xs text-fd-muted-foreground empty:hidden",
                      i() === selected() && "text-fd-primary",
                    )}
                  >
                    {tab.description}
                  </p>
                </Link>
              </Show>
            )}
          </For>
        </PopoverContent>
      </Popover>
    </Show>
  );
}
