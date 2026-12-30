import type { ComponentProps, JSX } from "@solidjs/web";

import { createMemo, For, omit, Show } from "solid-js";

import type { LayoutTab } from "@/layouts/shared";

import { SidebarTabsDropdown } from "@/components/sidebar/tabs/dropdown";
import { Link } from "@/framework";
import { cn } from "@/utils/cn";

import { useActiveTabs } from "../shared/use-active-tabs";

/** The tabs of the layout, in a row below the navbar. */
export function LayoutHeaderTabs(
  props: ComponentProps<"div"> & { tabs: LayoutTab[] },
): JSX.Element {
  const { tabs, selected } = useActiveTabs(() => props.tabs);
  const typedTabs = createMemo(() =>
    props.tabs.filter((tab) => typeof tab.$folder?.root === "string"),
  );

  const rest = omit(props, "tabs");
  return (
    <div {...rest} class={cn("flex flex-row items-end gap-6", props.class)}>
      <Show when={typedTabs().length > 0}>
        <SidebarTabsDropdown options={typedTabs()} class="my-auto p-1" />
      </Show>
      <For each={tabs()}>
        {(tab, i) => (
          <Link
            {...tab.props}
            href={
              typeof tab.props?.href === "string" ? tab.props.href : tab.url
            }
            class={cn(
              "inline-flex border-b-2 border-transparent transition-colors items-center pb-1.5 font-medium gap-2 text-fd-muted-foreground text-sm text-nowrap hover:text-fd-accent-foreground",
              tab.unlisted === true && selected() !== i() && "hidden",
              selected() === i() && "border-fd-primary text-fd-primary",
              tab.props?.class,
            )}
          >
            {tab.title}
          </Link>
        )}
      </For>
    </div>
  );
}
