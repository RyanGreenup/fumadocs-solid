import type { ComponentProps, JSX } from "@solidjs/web";

import { Dialog, DialogContent } from "@ui-sdk/solid/dialog";

import { useSidebar } from "@/components/sidebar/base";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { NAVIGATION_PANEL } from "./navigation-panel";

/**
 * The dialog that slides the sidebar over the page. A click outside the
 * sidebar closes it.
 */
function SidebarContent(props: ComponentProps<"aside">): JSX.Element {
  const sidebar = useSidebar();
  return (
    <Dialog
      open={sidebar.open}
      onOpenChange={(value) => {
        sidebar.setOpen(value);
      }}
      persistentElements={[NAVIGATION_PANEL]}
    >
      <DialogContent
        inline
        keepMounted
        aria-label={t("Sidebar", { note: "aria-label" })}
        class="group/flux-sidebar fixed inset-0 z-30 m-0 size-full max-h-none max-w-none border-0 p-0 py-10 shadow-none backdrop-blur-md bg-fd-background/60 transition-opacity duration-300 ease-[ease] data-starting-style:opacity-0 data-ending-style:opacity-0"
        onClick={(e) => {
          const inside = e
            .composedPath()
            .some(
              (node) => node instanceof Element && node.id === "nd-sidebar",
            );
          if (!inside) {
            sidebar.setOpen(false);
          }
        }}
      >
        <div class="absolute top-0 min-h-0 inset-x-0 bottom-26 overflow-y-auto fd-scroll-container py-16 mask-[linear-gradient(to_bottom,transparent,white_--spacing(14),white_calc(100%---spacing(14)),transparent)] transition-[translate,opacity] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none lg:text-sm group-data-starting-style/flux-sidebar:translate-y-[80%] group-data-starting-style/flux-sidebar:opacity-0 group-data-ending-style/flux-sidebar:translate-y-[80%] group-data-ending-style/flux-sidebar:opacity-0">
          <aside
            id="nd-sidebar"
            {...props}
            class={cn("mx-auto sm:max-w-[400px]", props.class)}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export { SidebarContent };
