import type { ComponentProps, JSX } from "@solidjs/web";

import { createMemo, omit, For } from "solid-js";

import type { SidebarProviderProps as BaseProviderProps } from "@/components/sidebar/base";
import type { SidebarPageTreeComponents } from "@/components/sidebar/page-tree";

import { SidebarProvider as BaseProvider } from "@/components/sidebar/base";
import { cn } from "@/utils/cn";

import { useFluxLayout } from "../context";
import { SidebarContent } from "../sidebar-content";
import { SidebarLinkItem, SidebarPageTree } from "../sidebar-items";

interface SidebarProps extends ComponentProps<"aside"> {
  components?: Partial<SidebarPageTreeComponents>;
  banner?: JSX.Element;
  footer?: JSX.Element;
}

type SidebarProviderProps = Omit<BaseProviderProps, "collapsible">;

/** Holds whether the sidebar is open. It has no collapsed state. */
function SidebarProvider(props: SidebarProviderProps): JSX.Element {
  return <BaseProvider {...props} collapsible={false} />;
}

/** The sidebar of the layout, which covers the page while it is open. */
function Sidebar(props: SidebarProps): JSX.Element {
  const layout = useFluxLayout();
  const links = createMemo(() =>
    layout.menuItems.filter((v) => v.type !== "icon"),
  );
  const rest = omit(props, "footer", "banner", "components");
  return (
    <SidebarContent {...rest}>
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

export type { SidebarProps, SidebarProviderProps };
export { SidebarProvider, Sidebar };
export { useSidebar } from "@/components/sidebar/base";
export { SidebarTrigger } from "../sidebar-trigger";
