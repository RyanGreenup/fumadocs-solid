import type { ComponentProps, JSX } from "@solidjs/web";

import { Check, ChevronsUpDown } from "@lucide/solid";
import { createMemo, createSignal, For, omit, Show } from "solid-js";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useTabsGroups, useTreePath } from "@/contexts/tree";
import { Link, usePathname } from "@/framework";
import { cn } from "@/utils/cn";

import { isLayoutTabActive, type LayoutTab } from "../../shared";

export interface TabDropdownProps extends ComponentProps<"button"> {
  placeholder?: JSX.Element;
  tabs: LayoutTab[];
}

export function TabDropdown(props: TabDropdownProps) {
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
  return (
    <Show when={tabs()}>
      <Popover open={open()} onOpenChange={setOpen}>
        {(selected() !== -1 || props.placeholder) && (
          <PopoverTrigger
            {...omit(props, "tabs", "placeholder")}
            disabled={props.disabled === "" || props.disabled}
            style={props.style || undefined}
            class={cn(
              "flex items-center gap-2 rounded-xl overflow-hidden p-1.5 border shadow-sm text-sm text-start transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground data-open:bg-fd-accent data-open:text-fd-accent-foreground",
              props.class,
            )}
          >
            <span class="grid w-full min-w-0">
              {props.placeholder && (
                <span class={labelClass(-1, selected())}>
                  {props.placeholder}
                </span>
              )}
              <For each={tabs()} keyed={false}>
                {(tab, i) => (
                  <span class={labelClass(i, selected())}>
                    <span class="size-4.5 shrink-0 empty:hidden">
                      {tab().icon}
                    </span>
                    <span class="font-medium">{tab().title}</span>
                  </span>
                )}
              </For>
            </span>
            <ChevronsUpDown class="shrink-0 ms-auto size-4 text-fd-muted-foreground" />
          </PopoverTrigger>
        )}
        <PopoverContent
          align="start"
          class="flex flex-col gap-1 max-w-svw p-1 fd-scroll-container"
        >
          <For each={tabs()}>
            {(item, i) => (
              <Show when={!item.unlisted || i() === selected()}>
                <Link
                  onClick={() => setOpen(false)}
                  {...item.props}
                  href={
                    typeof item.props?.href === "string"
                      ? item.props.href
                      : item.url
                  }
                  class={cn(
                    "flex items-center gap-1.5 rounded-lg p-1.5 hover:bg-fd-accent hover:text-fd-accent-foreground",
                    item.props?.class,
                  )}
                >
                  <div class="shrink-0 mb-auto size-4.5 empty:hidden">
                    {item.icon}
                  </div>
                  <div>
                    <p class="text-sm font-medium leading-none">{item.title}</p>
                    <p class="text-[0.8125rem] text-fd-muted-foreground mt-1 empty:hidden">
                      {item.description}
                    </p>
                  </div>
                  <Check
                    class={cn(
                      "shrink-0 ms-auto size-3.5 text-fd-primary",
                      i() !== selected() && "invisible",
                    )}
                  />
                </Link>
              </Show>
            )}
          </For>
        </PopoverContent>
      </Popover>
    </Show>
  );
}

/** every label stays mounted, the current one slides in the direction of its order */
function labelClass(index: number, current: number): string {
  return cn(
    "col-start-1 row-start-1 flex min-w-0 overflow-hidden items-center text-nowrap gap-1.5 transition-[translate,opacity,visibility] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1),cubic-bezier(0.25,0.1,0.35,1),cubic-bezier(0.25,0.1,0.35,1)] motion-reduce:transition-none",
    index !== current && "invisible opacity-0",
    index < current && "-translate-y-full",
    index > current && "translate-y-full",
  );
}
