import type { JSX } from "@solidjs/web";

import { MessageCircleIcon, SunMoonIcon } from "@lucide/solid";
import { MenuItem } from "@ui-sdk/solid/menu";
import { Show } from "solid-js";

import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { useSpaciousLayout } from "./context";
import { itemClass } from "./menu-styles";
import { ThemeSegments } from "./theme-segments";

/** The AI chat item and the theme control. */
function MainSection(): JSX.Element {
  const layout = useSpaciousLayout();
  const { slots } = layout;
  return (
    <Show
      when={layout.props.aiChat !== undefined || slots.themeSwitch !== false}
    >
      <div class="flex flex-col p-1">
        <Show when={layout.props.aiChat}>
          <MenuItem
            class={cn(itemClass, "lg:hidden")}
            onSelect={() =>
              layout.props.aiChat?.onOpenChange(!layout.props.aiChat.open)
            }
          >
            <MessageCircleIcon class="text-fd-muted-foreground" />
            {t("Ask AI", { note: "AI chat button" })}
          </MenuItem>
        </Show>
        <Show when={slots.themeSwitch}>
          <div class="flex items-center gap-3 py-1 ps-2.5 pe-1">
            <SunMoonIcon class="size-4 text-fd-muted-foreground" />
            <span aria-hidden="true" class="flex-1">
              {t("Theme", { note: "site menu" })}
            </span>
            <ThemeSegments />
          </div>
        </Show>
      </div>
    </Show>
  );
}

export { MainSection };
