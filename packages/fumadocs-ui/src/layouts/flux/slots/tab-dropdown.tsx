import type { ComponentProps, JSX } from "@solidjs/web";

import { Check, ChevronsUpDown } from "@lucide/solid";
import { createSignal, For, omit, Show } from "solid-js";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Link } from "@/framework";
import { cn } from "@/utils/cn";
import { definedStyle } from "@/utils/defined-style";

import type { LayoutTab } from "../../shared";

import { useActiveTabs } from "../../shared/use-active-tabs";

interface TabDropdownProps extends ComponentProps<"button"> {
  placeholder?: JSX.Element;
  tabs: LayoutTab[];
}

/** The links to each tab, with a check mark on the active one. */
function TabOptions(props: {
  tabs: LayoutTab[] | undefined;
  selected: number;
  onSelect: () => void;
}): JSX.Element {
  return (
    <For each={props.tabs}>
      {(item, i) => (
        <Show when={item.unlisted !== true || i() === props.selected}>
          <Link
            onClick={() => {
              props.onSelect();
            }}
            {...item.props}
            href={
              typeof item.props?.href === "string" ? item.props.href : item.url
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
                i() !== props.selected && "invisible",
              )}
            />
          </Link>
        </Show>
      )}
    </For>
  );
}

/** The button that lists the tabs of the layout. */
function TabDropdown(props: TabDropdownProps): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const { tabs, selected } = useActiveTabs(() => props.tabs);
  const rest = omit(props, "tabs", "placeholder");
  return (
    <Show when={tabs()}>
      <Popover
        open={open()}
        onOpenChange={(value) => {
          setOpen(value);
        }}
      >
        <Show when={selected() !== -1 || props.placeholder}>
          <PopoverTrigger
            {...rest}
            disabled={props.disabled === "" || props.disabled}
            style={definedStyle(props.style)}
            class={cn(
              "flex items-center gap-2 rounded-xl overflow-hidden p-1.5 border shadow-sm text-sm text-start transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground data-open:bg-fd-accent data-open:text-fd-accent-foreground",
              props.class,
            )}
          >
            <span class="grid w-full min-w-0">
              <Show when={props.placeholder}>
                <span class={labelClass(-1, selected())}>
                  {props.placeholder}
                </span>
              </Show>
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
        </Show>
        <PopoverContent
          align="start"
          class="flex flex-col gap-1 max-w-svw p-1 fd-scroll-container"
        >
          <TabOptions
            tabs={tabs()}
            selected={selected()}
            onSelect={() => {
              setOpen(false);
            }}
          />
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

export type { TabDropdownProps };
export { TabDropdown };
