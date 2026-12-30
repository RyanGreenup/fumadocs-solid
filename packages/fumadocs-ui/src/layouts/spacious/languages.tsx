import type { JSX } from "@solidjs/web";

import { LanguagesIcon, ChevronsUpDownIcon, CheckIcon } from "@lucide/solid";
import {
  MenuSub,
  MenuSubTrigger,
  MenuSubContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuItemIndicator,
} from "@ui-sdk/solid/menu";
import { For } from "solid-js";

import { useI18n } from "@/contexts/i18n";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { itemClass, popupClass } from "./menu-styles";

/** The submenu of languages. */
function Languages(props: { class?: string }): JSX.Element {
  const i18n = useI18n();
  return (
    <div class={cn("p-1", props.class)}>
      <MenuSub>
        <MenuSubTrigger class={cn(itemClass, "data-open:bg-fd-accent")}>
          <LanguagesIcon class="text-fd-muted-foreground" />
          <span class="flex-1 whitespace-nowrap">{t("Language")}</span>
          <span class="truncate text-fd-muted-foreground">
            {i18n.locales?.find((item) => item.locale === i18n.locale)?.name}
          </span>
          <ChevronsUpDownIcon class="size-3.5! text-fd-muted-foreground" />
        </MenuSubTrigger>
        <MenuSubContent
          sideOffset={8}
          alignOffset={-4}
          class={cn(popupClass, "min-w-44 p-1")}
        >
          <MenuRadioGroup
            value={i18n.locale}
            onValueChange={(value) => i18n.onChange?.(value)}
          >
            <For each={i18n.locales}>
              {(item) => (
                <MenuRadioItem
                  value={item.locale}
                  closeOnSelect
                  class={itemClass}
                >
                  <span class="flex-1">{item.name}</span>
                  <MenuItemIndicator>
                    <CheckIcon class="text-fd-primary" />
                  </MenuItemIndicator>
                </MenuRadioItem>
              )}
            </For>
          </MenuRadioGroup>
        </MenuSubContent>
      </MenuSub>
    </div>
  );
}

export { Languages };
