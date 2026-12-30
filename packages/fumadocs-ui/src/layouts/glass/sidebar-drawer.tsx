import type { ComponentProps, JSX } from "@solidjs/web";

import { LanguagesIcon, ChevronsUpDown } from "@lucide/solid";
import { Drawer, DrawerBackdrop, DrawerContent } from "@ui-sdk/solid/drawer";
import { Show } from "solid-js";

import { cn } from "@/utils/cn";

import { useGlassLayout } from "./context";
import { DrawerHeader } from "./sidebar-drawer-header";
import { IconLinks } from "./sidebar-icon-links";
import { SidebarItems } from "./sidebar-items";

interface SidebarDrawerProps {
  contentProps?: ComponentProps<"div">;
}

/** The sidebar on narrow screens. */
function SidebarDrawer(props: SidebarDrawerProps): JSX.Element {
  const layout = useGlassLayout();
  const { slots } = layout;
  return (
    <Drawer controller={slots.sidebar.drawerController} side="end">
      <DrawerBackdrop class="fixed inset-0 bg-fd-overlay backdrop-blur-sm" />
      <DrawerContent
        id="nd-mobile-sidebar"
        class="flex flex-col w-[360px] h-full max-w-[calc(100vw-3rem)] border-l bg-fd-background text-fd-foreground text-[0.9375rem] outline-hidden shadow-md"
      >
        <div
          {...props.contentProps}
          class={cn(
            "flex flex-col min-h-0 flex-1 overflow-y-auto overscroll-contain px-3",
            props.contentProps?.class,
          )}
        >
          <div class="sticky flex flex-col gap-2 top-0 pt-4 pb-2 bg-fd-background shadow-lg shadow-fd-background">
            <DrawerHeader />
            <Show when={slots.languageSelect} keyed>
              {(languageSelect) => (
                <languageSelect.root
                  variant="secondary"
                  class="px-2.5 gap-2 rounded-lg"
                >
                  <LanguagesIcon class="size-4 text-fd-muted-foreground shrink-0" />
                  <languageSelect.text />
                  <ChevronsUpDown class="ms-auto size-3.5 text-fd-muted-foreground shrink-0" />
                </languageSelect.root>
              )}
            </Show>
          </div>
          <div class="flex flex-col py-2 flex-1">
            <SidebarItems />
          </div>
          <div class="flex items-center sticky bottom-0 bg-fd-background px-1 pt-2 pb-4 border-t mt-2 empty:hidden">
            <IconLinks />
            <Show when={slots.themeSwitch} keyed>
              {(ThemeSwitch) => <ThemeSwitch class="p-0 ms-auto" />}
            </Show>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

export type { SidebarDrawerProps };
export { SidebarDrawer };
