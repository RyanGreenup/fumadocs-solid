import type { JSX } from "@solidjs/web";

import { Languages, PanelLeft } from "@lucide/solid";
import { dynamicComponent, Show } from "solid-js";

import type { SidebarPageTreeComponents } from "@/components/sidebar/page-tree";

import {
  SidebarDrawer,
  SidebarDrawerOverlay,
  SidebarDrawerContent,
  SidebarTrigger,
} from "@/components/sidebar/base";
import { SidebarTabsDropdown } from "@/components/sidebar/tabs/dropdown";
import { buttonVariants } from "@/components/ui/button";

import { useDocsLayout } from "./context";
import { IconLinks, SidebarLinks } from "./sidebar-links";

/** The sidebar on narrow screens. */
function Drawer(props: {
  components?: Partial<SidebarPageTreeComponents>;
  banner?: JSX.Element;
  footer?: JSX.Element;
}): JSX.Element {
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
    <SidebarDrawer>
      <SidebarDrawerOverlay class="backdrop-blur-xs" />
      <SidebarDrawerContent class="text-[0.9375rem] flex flex-col gap-0 p-0 shadow-lg border-s w-[85%] max-w-[380px] bg-fd-background">
        <div class="flex flex-col gap-3 p-4 pb-2">
          <div class="flex text-fd-muted-foreground items-center gap-1.5">
            <div class="flex flex-1">
              <IconLinks class="p-2" />
            </div>
            <Language>
              <Languages class="size-4.5" />
              <LanguageText />
            </Language>
            <Theme class="p-0" />
            <SidebarTrigger
              class={buttonVariants({
                variant: "ghost",
                size: "icon-sm",
                class: "p-2",
              })}
            >
              <PanelLeft />
            </SidebarTrigger>
          </div>
          <Show when={layout.props.tabs.length > 0}>
            <SidebarTabsDropdown options={layout.props.tabs} />
          </Show>
          {props.banner}
        </div>
        <SidebarLinks components={props.components} />
        <div class="flex flex-col border-t p-4 pt-2 empty:hidden">
          {props.footer}
        </div>
      </SidebarDrawerContent>
    </SidebarDrawer>
  );
}

export { Drawer };
