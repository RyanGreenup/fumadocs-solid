import type { JSX } from "@solidjs/web";

import { SidebarIcon } from "@lucide/solid";
import { dynamic } from "@solidjs/web";
import { Button } from "@ui-sdk/solid/button";
import { Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { useGlassLayout } from "./context";
import { IconLinks } from "./sidebar-icon-links";
import { useSidebar } from "./sidebar-state";

/** The title, icon links and collapse button of the desktop sidebar. */
function SidebarHeader(): JSX.Element {
  const layout = useGlassLayout();
  const sidebar = useSidebar();
  const Title = dynamic(() => layout.slots.navTitle);
  return (
    <div class="flex items-start gap-1 pt-4 ps-4.5 pe-3.5 empty:hidden">
      <Title class="flex text-sm items-center font-semibold gap-2 me-auto" />
      <div class="flex -mt-1.5 -me-1.5 empty:hidden">
        <IconLinks />
        <Show when={sidebar.collapsible}>
          <Button
            aria-label={t("Hide Sidebar")}
            aria-controls="nd-sidebar"
            aria-expanded="true"
            class={cn(
              buttonVariants({ variant: "ghost", size: "icon-sm" }),
              "text-fd-muted-foreground",
            )}
            onClick={() => {
              sidebar.setCollapsed(true);
            }}
          >
            <SidebarIcon />
          </Button>
        </Show>
      </div>
    </div>
  );
}

export { SidebarHeader };
