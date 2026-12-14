import type { ComponentProps, JSX } from "@solidjs/web";

import { XIcon, SidebarIcon } from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import { Dialog, DialogContent } from "@ui-sdk/solid/dialog";
import { createMemo, For, omit } from "solid-js";

import * as Base from "@/components/sidebar/base";
import { createLinkItemRenderer } from "@/components/sidebar/link-item";
import {
  createPageTreeRenderer,
  type SidebarPageTreeComponents,
} from "@/components/sidebar/page-tree";
import {
  FolderContent,
  sidebarItems,
} from "@/layouts/notebook/slots/sidebar-items";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { useFluxLayout } from "..";
import { NAVIGATION_PANEL } from "../navigation-panel";

export interface SidebarProps extends ComponentProps<"aside"> {
  components?: Partial<SidebarPageTreeComponents>;
  banner?: JSX.Element;
  footer?: JSX.Element;
}

export type SidebarProviderProps = Omit<
  Base.SidebarProviderProps,
  "collapsible"
>;

export const { useSidebar } = Base;

export function SidebarProvider(props: SidebarProviderProps) {
  return <Base.SidebarProvider {...props} collapsible={false} />;
}

export function Sidebar(props: SidebarProps) {
  const layout = useFluxLayout();
  const links = createMemo(() =>
    layout.menuItems.filter((v) => v.type !== "icon"),
  );
  return (
    <SidebarContent {...omit(props, "footer", "banner", "components")}>
      <div class="flex flex-col gap-3 p-4 pb-2 empty:hidden">
        {props.banner}
      </div>
      <div class="flex flex-col p-4">
        <For each={links()}>
          {(item, i) => (
            <SidebarLinkItem
              item={item}
              class={cn(i() === links().length - 1 && "mb-4")}
            />
          )}
        </For>
        <SidebarPageTree {...props.components} />
      </div>
      {props.footer}
    </SidebarContent>
  );
}

export function SidebarTrigger(props: ComponentProps<"button">) {
  const sidebar = useSidebar();
  return (
    <Button
      aria-label={
        sidebar.open
          ? t("Close Sidebar", { note: "aria-label" })
          : t("Open Sidebar", { note: "aria-label" })
      }
      aria-expanded={sidebar.open ? "true" : "false"}
      aria-controls="nd-sidebar"
      onClick={() => sidebar.setOpen(!sidebar.open)}
      {...props}
      type={
        props.type === "submit" || props.type === "reset"
          ? props.type
          : "button"
      }
      disabled={props.disabled === "" || props.disabled}
      style={props.style || undefined}
    >
      <span class="grid *:col-start-1 *:row-start-1 *:transition-[translate,opacity] *:duration-200 *:ease-[ease-out] motion-reduce:*:transition-none">
        <SidebarIcon
          class={sidebar.open ? "translate-y-full opacity-0" : "delay-200"}
        />
        <XIcon
          class={sidebar.open ? "delay-200" : "translate-y-full opacity-0"}
        />
      </span>
    </Button>
  );
}

function SidebarContent(props: ComponentProps<"aside">) {
  const sidebar = useSidebar();
  return (
    <Dialog
      open={sidebar.open}
      onOpenChange={sidebar.setOpen}
      persistentElements={[NAVIGATION_PANEL]}
    >
      <DialogContent
        inline
        keepMounted
        aria-label={t("Sidebar", { note: "aria-label" })}
        class="group/flux-sidebar fixed inset-0 z-30 m-0 size-full max-h-none max-w-none border-0 p-0 py-10 shadow-none backdrop-blur-md bg-fd-background/60 transition-opacity duration-300 ease-[ease] data-starting-style:opacity-0 data-ending-style:opacity-0"
        onClick={() => sidebar.setOpen(false)}
      >
        <div class="absolute top-0 min-h-0 inset-x-0 bottom-26 overflow-y-auto fd-scroll-container py-16 mask-[linear-gradient(to_bottom,transparent,white_--spacing(14),white_calc(100%---spacing(14)),transparent)] transition-[translate,opacity] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none lg:text-sm group-data-starting-style/flux-sidebar:translate-y-[80%] group-data-starting-style/flux-sidebar:opacity-0 group-data-ending-style/flux-sidebar:translate-y-[80%] group-data-ending-style/flux-sidebar:opacity-0">
          <aside
            id="nd-sidebar"
            onClick={(e) => e.stopPropagation()}
            {...props}
            class={cn("mx-auto sm:max-w-[400px]", props.class)}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SidebarFolderContent(
  props: ComponentProps<typeof Base.SidebarFolderContent>,
) {
  const folder = Base.useFolder()!;
  return (
    <FolderContent {...props}>
      <div
        class={cn(
          "transition-opacity duration-300 ease-[ease] starting:opacity-0",
          !folder.open && "opacity-0",
        )}
      >
        {props.children}
      </div>
    </FolderContent>
  );
}

const components = { ...sidebarItems, SidebarFolderContent };
const SidebarPageTree = createPageTreeRenderer(components);
const SidebarLinkItem = createLinkItemRenderer(components);
