import type { JSX } from "@solidjs/web";

import { PanelLeft, Languages, ChevronDown } from "@lucide/solid";
import { dynamicComponent, Show } from "solid-js";

import { SidebarCollapseTrigger } from "@/components/sidebar/base";
import { SidebarTabsDropdown } from "@/components/sidebar/tabs/dropdown";
import { buttonVariants } from "@/components/ui/button";

import { useDocsLayout } from "./context";
import { IconLinks } from "./sidebar-links";

/** The title, search and tabs above the desktop sidebar. */
function SidebarHeader(props: {
  collapsible?: boolean;
  banner?: JSX.Element;
}): JSX.Element {
  const layout = useDocsLayout();
  const { slots } = layout;
  const NavTitle = dynamicComponent(() => slots.navTitle);
  const Search = dynamicComponent(
    () => slots.searchTrigger !== false && slots.searchTrigger.full,
  );
  return (
    <div class="flex flex-col gap-3 p-4 pb-2">
      <div class="flex">
        <NavTitle class="inline-flex text-[0.9375rem] items-center gap-2.5 font-medium me-auto" />
        {layout.props.nav?.children}
        <Show when={props.collapsible !== false}>
          <SidebarCollapseTrigger
            class={buttonVariants({
              variant: "ghost",
              size: "icon-sm",
              class: "mb-auto text-fd-muted-foreground",
            })}
          >
            <PanelLeft />
          </SidebarCollapseTrigger>
        </Show>
      </div>
      <Search hideIfDisabled />
      <Show when={layout.props.tabs.length > 0}>
        <SidebarTabsDropdown
          options={
            layout.props.tabMode === "auto"
              ? layout.props.tabs
              : layout.props.tabs.filter(
                  (tab) => typeof tab.$folder?.root === "string",
                )
          }
        />
      </Show>
      {props.banner}
    </div>
  );
}

/** The language, theme and icon links below the desktop sidebar. */
function SidebarFooter(props: { footer?: JSX.Element }): JSX.Element {
  const layout = useDocsLayout();
  const { slots } = layout;
  const Language = dynamicComponent(
    () => slots.languageSelect !== false && slots.languageSelect.root,
  );
  const LanguageText = dynamicComponent(
    () => slots.languageSelect !== false && slots.languageSelect.text,
  );
  const Theme = dynamicComponent(() => slots.themeSwitch);
  return (
    <Show
      when={
        slots.languageSelect !== false ||
        layout.menuItems.some((item) => item.type === "icon") ||
        slots.themeSwitch !== false ||
        props.footer
      }
    >
      <div class="flex flex-col p-4 pt-2">
        <Language
          variant="secondary"
          class="text-fd-muted-foreground text-start justify-start bg-fd-secondary/50 mb-2"
        >
          <Languages class="size-4.5" />
          <LanguageText />
          <ChevronDown class="ms-auto size-3.5" />
        </Language>
        <div class="flex text-fd-muted-foreground items-center border bg-fd-secondary/50 p-0.5 pe-0 rounded-lg empty:hidden">
          <IconLinks />
          <Theme class="px-1 py-0 border-y-0 border-e-0 rounded-none ms-auto *:rounded-md" />
        </div>
        {props.footer}
      </div>
    </Show>
  );
}

export { SidebarFooter, SidebarHeader };
export { SidebarLinks } from "./sidebar-links";
export { Drawer } from "./sidebar-drawer";
