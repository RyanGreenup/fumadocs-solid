import type { JSX } from "@solidjs/web";

import { LanguagesIcon, SidebarIcon, MessageCircleIcon } from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import { Show } from "solid-js";

import { SidebarTrigger, useSidebar } from "@/components/sidebar/base";
import { buttonVariants } from "@/components/ui/button";
import { t } from "@/utils/t";

import { useSpaciousLayout } from "./context";
import { IconLinks } from "./icon-links";
import { itemVariants } from "./sidebar-items";

/** The icon links, preferences and close button of the drawer. */
function DrawerHeader(): JSX.Element {
  const { slots } = useSpaciousLayout();
  return (
    <div class="flex items-center gap-1.5 h-(--fd-header-height) ps-3.5 pe-2.5 text-fd-muted-foreground">
      <div class="flex flex-1">
        <IconLinks class="p-2" />
      </div>
      <Show when={slots.languageSelect} keyed>
        {(languageSelect) => (
          <languageSelect.root>
            <LanguagesIcon class="size-4.5" />
            <languageSelect.text />
          </languageSelect.root>
        )}
      </Show>
      <Show when={slots.themeSwitch} keyed>
        {(ThemeSwitch) => <ThemeSwitch class="p-0" />}
      </Show>
      <SidebarTrigger
        class={buttonVariants({
          variant: "ghost",
          size: "icon-sm",
          class: "p-2",
        })}
      >
        <SidebarIcon />
      </SidebarTrigger>
    </div>
  );
}

/** The button that opens the AI chat from the drawer. */
function AskAI(): JSX.Element {
  const sidebar = useSidebar();
  const layout = useSpaciousLayout();
  return (
    <Show when={layout.props.aiChat}>
      <Button
        type="button"
        class={itemVariants({ class: "hover:bg-fd-accent/60" })}
        onClick={() => {
          sidebar.setOpen(false);
          layout.props.aiChat?.onOpenChange(true);
        }}
      >
        <MessageCircleIcon />
        {t("Ask AI")}
      </Button>
    </Show>
  );
}

export { DrawerHeader, AskAI };
