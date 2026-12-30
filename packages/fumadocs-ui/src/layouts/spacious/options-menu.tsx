import type { JSX } from "@solidjs/web";

import { EllipsisIcon } from "@lucide/solid";
import { Menu, MenuTrigger, MenuContent } from "@ui-sdk/solid/menu";
import { createMemo, Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { useSpaciousLayout } from "./context";
import { MenuSections } from "./menu-sections";
import { popupClass } from "./menu-styles";

/** The menu of theme options, with the other actions on narrower screens. */
function OptionsMenu(): JSX.Element {
  const layout = useSpaciousLayout();
  const { slots } = layout;
  const iconLinks = createMemo(() =>
    layout.menuItems.filter((item) => item.type === "icon"),
  );
  return (
    <Show
      when={
        layout.props.aiChat !== undefined ||
        slots.themeSwitch !== false ||
        slots.languageSelect !== false ||
        iconLinks().length > 0
      }
    >
      <Menu>
        <MenuTrigger
          aria-label={t("Options", { note: "aria-label" })}
          class={cn(
            buttonVariants({ variant: "ghost", size: "icon-sm" }),
            "text-fd-muted-foreground data-open:bg-fd-accent data-open:text-fd-accent-foreground",
            // only the theme options remain on wider viewports
            slots.themeSwitch === false && "lg:hidden",
          )}
        >
          <EllipsisIcon />
        </MenuTrigger>
        <MenuContent
          align="end"
          sideOffset={8}
          class={cn(popupClass, "w-64 *:not-first:border-t")}
        >
          <MenuSections />
        </MenuContent>
      </Menu>
    </Show>
  );
}

export { OptionsMenu };
