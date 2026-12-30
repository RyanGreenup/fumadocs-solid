import type { JSX } from "@solidjs/web";

import { ChevronDown } from "@lucide/solid";
import { NavigationMenuList } from "@ui-sdk/solid/navigation-menu";
import { dynamicComponent } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import {
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { useHomeLayout } from "./context";
import { DesktopItems, MobileItems } from "./header-items";

/** The row of the navbar, and the menu that opens below it on narrow screens. */
function HeaderBar(props: {
  open: boolean;
  setOpen: (open: boolean) => void;
}): JSX.Element {
  const layout = useHomeLayout();
  const { slots } = layout;
  const NavTitle = dynamicComponent(() => slots.navTitle);
  const SmallSearch = dynamicComponent(
    () => slots.searchTrigger !== false && slots.searchTrigger.sm,
  );
  return (
    <>
      <NavigationMenuList
        render={(part) => <div {...part} />}
        class="flex h-14 w-full mx-auto max-w-(--fd-layout-width) items-center px-4"
      >
        <NavTitle class="inline-flex items-center gap-2.5 font-semibold" />
        {layout.props.nav?.children}
        <DesktopItems />
        <div class="flex flex-row items-center ms-auto -me-1.5 lg:hidden">
          <SmallSearch hideIfDisabled class="p-2" />
          <CollapsibleTrigger
            aria-label={t("Toggle Menu", { note: "aria-label" })}
            class={buttonVariants({ size: "icon", variant: "ghost" })}
            onPointerEnter={() => {
              if (layout.props.nav?.enableHoverToOpen === true) {
                props.setOpen(true);
              }
            }}
          >
            <ChevronDown
              class={cn("transition-transform", props.open && "rotate-180")}
            />
          </CollapsibleTrigger>
        </div>
      </NavigationMenuList>
      <CollapsibleContent class="mx-auto max-w-(--fd-layout-width) lg:hidden">
        <MobileItems
          close={() => {
            props.setOpen(false);
          }}
        />
      </CollapsibleContent>
    </>
  );
}

export { HeaderBar };
