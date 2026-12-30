import type { JSX } from "@solidjs/web";

import {
  SidebarDrawer as BaseSidebarDrawer,
  SidebarDrawerOverlay,
  SidebarDrawerContent,
} from "@/components/sidebar/base";

import { DrawerHeader, AskAI } from "./sidebar-drawer-parts";
import { SidebarViewport } from "./sidebar-viewport";
import { TabsMenus } from "./tabs-menu";

/** The sidebar on narrow screens. */
function SidebarDrawer(): JSX.Element {
  return (
    <BaseSidebarDrawer>
      <SidebarDrawerOverlay class="backdrop-blur-xs" />
      <SidebarDrawerContent class="flex flex-col gap-0 p-0 w-[85%] max-w-95 text-[0.9375rem] bg-fd-background border-s shadow-lg">
        <DrawerHeader />
        <div class="flex flex-col gap-2 px-3 empty:hidden">
          <TabsMenus />
          <AskAI />
        </div>
        <SidebarViewport />
      </SidebarDrawerContent>
    </BaseSidebarDrawer>
  );
}

export { SidebarDrawer };
