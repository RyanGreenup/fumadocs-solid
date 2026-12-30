import type { JSX } from "@solidjs/web";

import { MessageCircleIcon, XIcon } from "@lucide/solid";
import { dynamic } from "@solidjs/web";
import { Button } from "@ui-sdk/solid/button";
import { DrawerTitle, DrawerClose } from "@ui-sdk/solid/drawer";
import { Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { useGlassLayout } from "./context";

/** The title, AI chat button and close button of the drawer. */
function DrawerHeader(): JSX.Element {
  const layout = useGlassLayout();
  const { slots } = layout;
  const Title = dynamic(() => slots.navTitle);
  return (
    <div class="flex items-center gap-1.5 ps-2.5">
      <DrawerTitle
        render={(attrs) => (
          <Title
            {...attrs}
            class="flex items-center font-semibold gap-2 flex-1"
          />
        )}
      />
      <Show when={layout.props.aiChat}>
        <Button
          class={cn(
            buttonVariants({ variant: "secondary", size: "sm" }),
            "rounded-full h-8 gap-1.5",
          )}
          onClick={() => {
            layout.props.aiChat?.onOpenChange(!layout.props.aiChat.open);
            slots.sidebar.drawerController.close();
          }}
        >
          <MessageCircleIcon class="size-4 text-fd-muted-foreground" />
          {t("Ask AI", { note: "AI chat button" })}
        </Button>
      </Show>
      <DrawerClose
        aria-label={t("Close Sidebar", { note: "aria-label" })}
        class={cn(
          buttonVariants({ variant: "secondary", size: "icon-sm" }),
          "rounded-full",
        )}
      >
        <XIcon />
      </DrawerClose>
    </div>
  );
}

export { DrawerHeader };
