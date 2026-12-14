import type { ComponentProps, JSX } from "@solidjs/web";

import { Check, ChevronsUpDown } from "@lucide/solid";
import { Popover, PopoverContent, PopoverTrigger } from "@ui-sdk/solid/popover";
import { createMemo, createSignal, For, omit, Show } from "solid-js";

import { useSidebar } from "@/components/sidebar/base";
import { useTabsGroups, useTreePath } from "@/contexts/tree";
import { Link, usePathname } from "@/framework";
import { isLayoutTabActive, type LayoutTab } from "@/layouts/shared";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

export type SidebarTabWithProps = LayoutTab;

type DropdownProps = Omit<ComponentProps<"button">, "placeholder"> & {
  placeholder?: JSX.Element;
  options: LayoutTab[];
};

/** One dropdown for each group of interchangeable root folders on the path. */
export function SidebarTabsDropdown(props: DropdownProps) {
  return (
    <For each={useTabsGroups(props.options)} keyed={(group) => group.active}>
      {(group) => <Dropdown {...props} options={group().options} />}
    </For>
  );
}

function Dropdown(props: DropdownProps) {
  const [open, setOpen] = createSignal(false);
  const sidebar = useSidebar();
  const pathname = usePathname();
  const selected = createMemo(() => {
    const path = useTreePath();
    const url = pathname();
    return props.options.findLast((item) => isLayoutTabActive(item, path, url));
  });

  const onClick = () => {
    sidebar.closeOnRedirect.current = false;
    setOpen(false);
  };

  return (
    <Popover open={open()} onOpenChange={setOpen}>
      <Show when={selected() || props.placeholder}>
        <PopoverTrigger
          {...omit(props, "options", "placeholder", "children")}
          style={props.style || undefined}
          disabled={props.disabled === "" || props.disabled}
          class={cn(
            "flex items-center gap-2 rounded-lg p-2 border bg-fd-secondary/50 text-start text-fd-secondary-foreground transition-colors hover:bg-fd-accent data-open:bg-fd-accent data-open:text-fd-accent-foreground",
            props.class,
          )}
        >
          <Show when={selected()} fallback={props.placeholder}>
            {(item) => (
              <>
                <div class="size-9 shrink-0 empty:hidden md:size-5">
                  {item().icon}
                </div>
                <div>
                  <p class="text-sm font-medium">{item().title}</p>
                  <p class="text-sm text-fd-muted-foreground empty:hidden md:hidden">
                    {item().description}
                  </p>
                </div>
              </>
            )}
          </Show>
          <ChevronsUpDown class="shrink-0 ms-auto size-4 text-fd-muted-foreground" />
        </PopoverTrigger>
      </Show>
      <PopoverContent
        aria-label={t("Tabs", { note: "aria-label" })}
        sideOffset={4}
        class="z-50 origin-(--transform-origin) overflow-y-auto max-h-(--available-height) min-w-[240px] max-w-[98vw] rounded-xl border bg-fd-popover/60 backdrop-blur-lg text-sm text-fd-popover-foreground shadow-lg focus-visible:outline-hidden data-closed:animate-fd-popover-out data-open:animate-fd-popover-in flex flex-col gap-1 w-(--anchor-width) p-1 fd-scroll-container"
      >
        <For each={props.options}>
          {(item) => (
            <Show when={!item.unlisted || item.url === selected()?.url}>
              <Link
                onClick={onClick}
                {...item.props}
                href={
                  typeof item.props?.href === "string"
                    ? item.props.href
                    : item.url
                }
                class={cn(
                  "flex items-center gap-2 rounded-lg p-1.5 hover:bg-fd-accent hover:text-fd-accent-foreground",
                  item.props?.class,
                )}
              >
                <div class="shrink-0 size-9 md:mb-auto md:size-5 empty:hidden">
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
                    item.url !== selected()?.url && "invisible",
                  )}
                />
              </Link>
            </Show>
          )}
        </For>
      </PopoverContent>
    </Popover>
  );
}
