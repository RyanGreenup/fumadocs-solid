import type { ComponentProps, JSX } from "@solidjs/web";

import { omit } from "solid-js";

import {
  SidebarDrawer,
  SidebarDrawerContent,
  SidebarDrawerOverlay,
} from "@/components/sidebar/base";
import { cn } from "@/utils/cn";
import { definedStyle } from "@/utils/defined-style";

import type { SidebarProps } from "./slots/sidebar";

import { DrawerFooter } from "./sidebar-footer";
import { DrawerHeader } from "./sidebar-header";
import { SidebarLinks } from "./sidebar-parts";

/** The sidebar on narrow screens. */
export function Drawer(
  props: Omit<ComponentProps<"aside">, "ref"> &
    Pick<SidebarProps, "banner" | "components" | "footer">,
): JSX.Element {
  const rest = omit(props, "banner", "footer", "components");
  return (
    <SidebarDrawer>
      <SidebarDrawerOverlay class="backdrop-blur-xs" />
      <SidebarDrawerContent
        {...rest}
        style={definedStyle(props.style)}
        class={cn(
          "text-[0.9375rem] flex flex-col gap-0 p-0 shadow-lg border-s w-[85%] max-w-[380px] bg-fd-background",
          props.class,
        )}
      >
        <DrawerHeader banner={props.banner} />
        <SidebarLinks components={props.components} />
        <DrawerFooter footer={props.footer} />
      </SidebarDrawerContent>
    </SidebarDrawer>
  );
}
