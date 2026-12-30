import type { ComponentProps, JSX } from "@solidjs/web";

import { ChevronsUpDown } from "@lucide/solid";
import { createSignal, For, omit, Show } from "solid-js";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Link } from "@/framework";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import type { LayoutTab } from "../shared";

import { useActiveTabs } from "../shared/use-active-tabs";

/** The links to each tab. */
function TabOptions(props: {
  tabs: LayoutTab[] | undefined;
  selected: number;
  onSelect: () => void;
}): JSX.Element {
  return (
    <For each={props.tabs}>
      {(tab, i) => (
        <Show when={tab.unlisted !== true || i() === props.selected}>
          <Link
            href={tab.url}
            class={cn(
              "text-sm px-2 py-1.5 rounded-lg",
              i() === props.selected
                ? "bg-fd-primary/10 text-fd-primary"
                : "hover:bg-fd-accent hover:text-fd-accent-foreground",
            )}
            onClick={() => {
              props.onSelect();
            }}
          >
            <div class="font-medium inline-flex items-center gap-2 [&_svg]:size-4">
              {tab.icon}
              {tab.title}
            </div>
            <p
              class={cn(
                "mt-1 text-xs text-fd-muted-foreground empty:hidden",
                i() === props.selected && "text-fd-primary",
              )}
            >
              {tab.description}
            </p>
          </Link>
        </Show>
      )}
    </For>
  );
}

/** The button that lists the tabs of the layout. */
export function LayoutTabsDropdown(
  props: {
    tabs: LayoutTab[];
    size?: "default" | "lg";
  } & ComponentProps<typeof PopoverTrigger>,
): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const { tabs, selected } = useActiveTabs(() => props.tabs);
  const current = (): LayoutTab | undefined => tabs()?.[selected()];
  const rest = omit(props, "tabs", "size", "class");
  return (
    <Show when={tabs()?.length}>
      <Popover
        open={open()}
        onOpenChange={(value) => {
          setOpen(value);
        }}
      >
        <PopoverTrigger
          {...rest}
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
