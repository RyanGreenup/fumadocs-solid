import type { JSX, ComponentProps } from "@solidjs/web";

import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerTitle,
} from "@ui-sdk/solid/drawer";
import { omit } from "solid-js";

import { t } from "@/utils/t";

import { useSidebar } from "./context";

/** The drawer that holds the sidebar on narrow screens. */
function SidebarDrawer(props: { children?: JSX.Element }): JSX.Element {
  const sidebar = useSidebar();
  return (
    <Drawer
      side="end"
      open={sidebar.open && sidebar.mode === "drawer"}
      onOpenChange={(value) => {
        sidebar.setOpen(value);
      }}
    >
      {props.children}
    </Drawer>
  );
}

/** The backdrop of the sidebar drawer. */
function SidebarDrawerOverlay(
  props: ComponentProps<typeof DrawerBackdrop>,
): JSX.Element {
  return <DrawerBackdrop {...props} />;
}

/** The content of the sidebar drawer. */
function SidebarDrawerContent(
  props: Omit<ComponentProps<typeof DrawerContent>, "children"> & {
    children?: JSX.Element;
  },
): JSX.Element {
  const rest = omit(props, "children");
  return (
    <DrawerContent
      id="nd-sidebar-mobile"
      initialFocus='#nd-sidebar-mobile [aria-controls="nd-sidebar-mobile"]'
      {...rest}
    >
      <DrawerTitle class="sr-only">
        {t("Sidebar", { note: "aria-label" })}
      </DrawerTitle>
      {props.children}
    </DrawerContent>
  );
}

export { SidebarDrawer, SidebarDrawerOverlay, SidebarDrawerContent };
