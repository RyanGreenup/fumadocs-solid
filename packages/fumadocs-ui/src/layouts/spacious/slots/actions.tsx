import type { ComponentProps, JSX } from "@solidjs/web";

import {
  MessageCircleIcon,
  LanguagesIcon,
  ChevronDownIcon,
} from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import { omit, Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { useSpaciousLayout } from "../context";
import { IconLinks } from "../icon-links";
import { OptionsMenu } from "../options-menu";

/** The buttons at the end of the page header. */
function HeaderActions(props: ComponentProps<"div">): JSX.Element {
  const layout = useSpaciousLayout();
  const { slots } = layout;
  const rest = omit(props, "class");
  return (
    <div
      class={cn(
        "flex items-center gap-0.5 rounded-lg bg-fd-background",
        props.class,
      )}
      {...rest}
    >
      <Show when={layout.props.aiChat?.open === false}>
        <Button
          type="button"
          class={cn(
            buttonVariants({ variant: "ghost" }),
            "h-7.5 gap-1.5 px-2 text-fd-muted-foreground max-lg:hidden",
          )}
          onClick={() => layout.props.aiChat?.onOpenChange(true)}
        >
          <MessageCircleIcon class="size-4" />
          {t("Ask AI")}
        </Button>
      </Show>
      <Show when={slots.languageSelect} keyed>
        {(languageSelect) => (
          <languageSelect.root class="h-7.5 gap-1.5 px-2 text-fd-muted-foreground max-lg:hidden">
            <LanguagesIcon class="size-4" />
            <languageSelect.text />
            <ChevronDownIcon class="size-3.5 transition-transform in-data-open:rotate-180" />
          </languageSelect.root>
        )}
      </Show>
      <IconLinks class="text-fd-muted-foreground max-lg:hidden" />
      <OptionsMenu />
    </div>
  );
}

export { HeaderActions };
