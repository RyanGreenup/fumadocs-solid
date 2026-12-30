import type { JSX } from "@solidjs/web";

import { ChevronsUpDownIcon, CheckIcon } from "@lucide/solid";
import { Menu, MenuTrigger, MenuContent, MenuItem } from "@ui-sdk/solid/menu";
import { createMemo, Show, For } from "solid-js";

import type { LayoutTab } from "@/layouts/shared";

import { useTabsGroups, useTreePath } from "@/contexts/tree";
import { usePathname, Link } from "@/framework";
import { isLayoutTabActive } from "@/layouts/shared";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { useSpaciousLayout } from "./context";

/** A menu for each group of tabs from the innermost active one. */
function TabsMenus(): JSX.Element {
  const layout = useSpaciousLayout();
  const groups = createMemo(() => useTabsGroups(layout.props.tabs));
  const start = createMemo(() =>
    Math.max(
      0,
      groups().findLastIndex((group) => typeof group.active?.root !== "string"),
    ),
  );

  return (
    <Show when={start() < groups().length}>
      <div class="flex flex-col rounded-xl border bg-fd-secondary/50 overflow-clip">
        <For each={groups()}>
          {(group, i) => (
            <Show when={i() >= start()}>
              <TabsMenu
                options={group.options}
                class={i() > start() ? "border-t" : undefined}
              />
            </Show>
          )}
        </For>
      </div>
    </Show>
  );
}

function TabsMenu(props: {
  options: LayoutTab[];
  class?: string;
}): JSX.Element {
  const pathname = usePathname();
  const selected = createMemo(() => {
    const path = useTreePath();
    return props.options.findLast((tab) =>
      isLayoutTabActive(tab, path, pathname()),
    );
  });

  return (
    <Menu>
      <MenuTrigger
        class={cn(
          "flex w-full h-10 items-center gap-3 ps-[calc(--spacing(2.5)-1px)] pe-2.5 text-start font-medium outline-hidden transition-colors hover:bg-fd-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fd-ring data-open:bg-fd-accent [&_svg]:size-4 [&_svg]:shrink-0",
          props.class,
        )}
      >
        <Show when={selected()}>{(tab) => <TabIcon tab={tab()} />}</Show>
        <span
          class={cn(
            "flex-1 truncate",
            !selected() && "text-fd-muted-foreground",
          )}
        >
          {selected()?.title ?? t("Layout Tab", { note: "layout tab trigger" })}
        </span>
        <ChevronsUpDownIcon class="size-3.5! text-fd-muted-foreground" />
      </MenuTrigger>
      <MenuContent
        align="start"
        sideOffset={8}
        alignOffset={-4}
        class="z-50 flex flex-col w-[calc(var(--anchor-width)+--spacing(2))] max-h-(--available-height) overflow-y-auto p-1 rounded-xl border bg-fd-popover text-sm text-fd-popover-foreground shadow-lg outline-hidden origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] data-starting-style:opacity-0 data-starting-style:scale-95 data-ending-style:opacity-0 data-ending-style:scale-97 data-ending-style:duration-100 motion-reduce:transition-none"
      >
        <For each={props.options}>
          {(tab) => (
            <Show when={tab.unlisted !== true || tab === selected()}>
              <MenuItem
                render={(attrs) => (
                  <Link {...tab.props} {...attrs} href={tab.url} />
                )}
                class={cn(
                  "flex w-full min-h-9 items-start gap-3 rounded-lg px-[calc(--spacing(2.5)-1px)] py-2 text-start outline-hidden transition-colors duration-100 data-highlighted:bg-fd-accent data-highlighted:text-fd-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0",
                  tab.props?.class,
                )}
              >
                <TabIcon tab={tab} class="mt-0.5" />
                <span class="flex flex-col flex-1 min-w-0">
                  <span class="truncate font-medium">{tab.title}</span>
                  <Show when={tab.description}>
                    <span class="truncate text-xs text-fd-muted-foreground">
                      {tab.description}
                    </span>
                  </Show>
                </span>
                <Show when={tab === selected()}>
                  <CheckIcon class="mt-0.5 text-fd-primary" />
                </Show>
              </MenuItem>
            </Show>
          )}
        </For>
      </MenuContent>
    </Menu>
  );
}

function TabIcon(props: { tab: LayoutTab; class?: string }): JSX.Element {
  const hasIcon = (): boolean => Boolean(props.tab.icon);
  return (
    <span
      class={cn(
        "flex items-center justify-center shrink-0 size-4 font-medium",
        !hasIcon() &&
          "rounded bg-fd-muted text-[10px] text-fd-muted-foreground",
        props.class,
      )}
    >
      {props.tab.icon ??
        (typeof props.tab.title === "string"
          ? props.tab.title.charAt(0)
          : undefined)}
    </span>
  );
}

export { TabsMenus };
