import type { ComponentProps, JSX } from "@solidjs/web";
import type { Component } from "solid-js";

import { omit } from "solid-js";

import type { SidebarPageTreeComponents } from "@/components/sidebar/page-tree";

import { SidebarContent } from "../sidebar-content";
import { Drawer } from "../sidebar-drawer";
import { SidebarFooter } from "../sidebar-footer";
import { SidebarHeader } from "../sidebar-header";
import { SidebarLinks } from "../sidebar-parts";

interface SidebarProps extends ComponentProps<"aside"> {
  components?: Partial<SidebarPageTreeComponents>;
  banner?: JSX.Element | Component<ComponentProps<"div">>;
  footer?: JSX.Element | Component<ComponentProps<"div">>;
  /**
   * Support collapsing the sidebar on desktop mode
   *
   * @default true
   */
  collapsible?: boolean;
}

/** The sidebar of the layout, in a drawer on narrow screens. */
function Sidebar(props: SidebarProps): JSX.Element {
  const rest = omit(props, "banner", "footer", "components", "collapsible");
  const drawerProps = omit(props, "ref", "collapsible");
  return (
    <>
      <SidebarContent {...rest}>
        <SidebarHeader banner={props.banner} collapsible={props.collapsible} />
        <SidebarLinks components={props.components} />
        <SidebarFooter footer={props.footer} />
      </SidebarContent>
      <Drawer {...drawerProps} />
    </>
  );
}

export type { SidebarProps };
export { Sidebar };
export type { SidebarProviderProps } from "@/components/sidebar/base";
export {
  SidebarCollapseTrigger,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/sidebar/base";
export { SidebarTabsDropdown } from "@/components/sidebar/tabs/dropdown";
