import type { ComponentProps, JSX } from "@solidjs/web";

import { Popover, PopoverContent } from "@ui-sdk/solid/popover";
import { createMemo, createSignal, For, omit, Show } from "solid-js";

import type { LayoutTab } from "@/layouts/shared";

import { useSidebar } from "@/components/sidebar/base";
import { useTabsGroups, useTreePath } from "@/contexts/tree";
import { usePathname } from "@/framework";
import { isLayoutTabActive } from "@/layouts/shared";
import { t } from "@/utils/t";

import { TabOption, TabTrigger } from "./option";

type SidebarTabWithProps = LayoutTab;

type DropdownProps = Omit<ComponentProps<"button">, "placeholder"> & {
  placeholder?: JSX.Element;
  options: LayoutTab[];
};

/** One dropdown for each group of interchangeable root folders on the path. */
function SidebarTabsDropdown(props: DropdownProps): JSX.Element {
  return (
    <For each={useTabsGroups(props.options)} keyed={(group) => group.active}>
      {(group) => <Dropdown {...props} options={group().options} />}
    </For>
  );
}

function Dropdown(props: DropdownProps): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const sidebar = useSidebar();
  const pathname = usePathname();
  const selected = createMemo(() => {
    const path = useTreePath();
    const url = pathname();
    return props.options.findLast((item) => isLayoutTabActive(item, path, url));
  });

  const onClick = (): void => {
    sidebar.closeOnRedirect.current = false;
    setOpen(false);
  };

  const rest = omit(props, "options", "placeholder", "children");
  return (
    <Popover
      open={open()}
      onOpenChange={(value) => {
        setOpen(value);
      }}
    >
      <Show when={Boolean(selected() ?? props.placeholder)}>
        <TabTrigger
          {...rest}
          selected={selected()}
          placeholder={props.placeholder}
        />
      </Show>
      <PopoverContent
        aria-label={t("Tabs", { note: "aria-label" })}
        sideOffset={4}
        class="z-50 origin-(--transform-origin) overflow-y-auto max-h-(--available-height) min-w-[240px] max-w-[98vw] rounded-xl border bg-fd-popover/60 backdrop-blur-lg text-sm text-fd-popover-foreground shadow-lg focus-visible:outline-hidden data-closed:animate-fd-popover-out data-open:animate-fd-popover-in flex flex-col gap-1 w-(--anchor-width) p-1 fd-scroll-container"
      >
        <For each={props.options}>
          {(item) => (
            <Show when={item.unlisted !== true || item.url === selected()?.url}>
              <TabOption
                tab={item}
                isSelected={item.url === selected()?.url}
                onClick={onClick}
              />
            </Show>
          )}
        </For>
      </PopoverContent>
    </Popover>
  );
}

export type { SidebarTabWithProps };
export { SidebarTabsDropdown };
