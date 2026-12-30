import type { JSX } from "@solidjs/web";

import { Languages, ChevronDown } from "@lucide/solid";
import { Separator } from "@ui-sdk/solid/separator";
import { dynamicComponent, For } from "solid-js";

import type { LinkItemType } from "@/layouts/shared";

import { useHomeLayout } from "./context";
import { renderMobileItem } from "./mobile-item";
import { renderNavItem } from "./nav-item";

/** The links, search and preferences in the navbar on wide screens. */
function DesktopItems(): JSX.Element {
  const layout = useHomeLayout();
  const { slots } = layout;
  const Search = dynamicComponent(
    () => slots.searchTrigger !== false && slots.searchTrigger.full,
  );
  const Theme = dynamicComponent(() => slots.themeSwitch);
  const Language = dynamicComponent(
    () => slots.languageSelect !== false && slots.languageSelect.root,
  );
  return (
    <>
      <ul class="flex flex-row items-center gap-2 px-6 max-sm:hidden">
        <For each={layout.navItems.filter((item) => !isSecondary(item))}>
          {(item) => renderNavItem(item, "text-sm")}
        </For>
      </ul>
      <div class="flex flex-row items-center justify-end gap-1.5 flex-1 max-lg:hidden">
        <Search
          hideIfDisabled
          class="w-full rounded-full ps-2.5 max-w-[240px]"
        />
        <Theme />
        <Language>
          <Languages class="size-5" />
        </Language>
        <ul class="flex flex-row gap-2 items-center empty:hidden">
          <For each={layout.navItems.filter(isSecondary)}>
            {(item) =>
              renderNavItem(
                item,
                item.type === "icon" ? "-mx-1 first:ms-0 last:me-0" : undefined,
              )
            }
          </For>
        </ul>
      </div>
    </>
  );
}

/** The links and preferences in the menu on narrow screens. */
function MobileItems(props: { close: () => void }): JSX.Element {
  const layout = useHomeLayout();
  const { slots } = layout;
  const Theme = dynamicComponent(() => slots.themeSwitch);
  const Language = dynamicComponent(
    () => slots.languageSelect !== false && slots.languageSelect.root,
  );
  const LanguageText = dynamicComponent(
    () => slots.languageSelect !== false && slots.languageSelect.text,
  );
  return (
    <div class="flex flex-col pt-2 p-4 sm:flex-row sm:items-center sm:justify-end">
      <For each={layout.menuItems.filter((item) => !isSecondary(item))}>
        {(item) => renderMobileItem(item, props.close, "sm:hidden")}
      </For>
      <div class="-ms-1.5 flex flex-row items-center gap-2 max-sm:mt-2">
        <For each={layout.menuItems.filter(isSecondary)}>
          {(item) =>
            renderMobileItem(
              item,
              props.close,
              item.type === "icon" ? "-mx-1 first:ms-0" : undefined,
            )
          }
        </For>
        <Separator class="flex-1" />
        <Language>
          <Languages class="size-5" />
          <LanguageText />
          <ChevronDown class="size-3 text-fd-muted-foreground" />
        </Language>
        <Theme />
      </div>
    </div>
  );
}

function isSecondary(item: LinkItemType): boolean {
  const secondary = "secondary" in item ? item.secondary : undefined;
  return secondary ?? item.type === "icon";
}

export { DesktopItems, MobileItems };
