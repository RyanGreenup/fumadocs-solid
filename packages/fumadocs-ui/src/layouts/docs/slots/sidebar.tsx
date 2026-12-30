import type { ComponentProps, JSX } from "@solidjs/web";

import { PanelLeft } from "@lucide/solid";
import { omit, Show } from "solid-js";

import type { SidebarPageTreeComponents } from "@/components/sidebar/page-tree";

import {
  SidebarCollapseTrigger,
  SidebarContent as BaseSidebarContent,
} from "@/components/sidebar/base";
import { buttonVariants } from "@/components/ui/button";
import { SearchTrigger } from "@/layouts/shared/slots/search-trigger";
import { cn } from "@/utils/cn";
import { mergeRefs } from "@/utils/merge-refs";

import {
  Drawer,
  SidebarFooter,
  SidebarHeader,
  SidebarLinks,
} from "../sidebar-parts";

interface SidebarProps extends ComponentProps<"aside"> {
  components?: Partial<SidebarPageTreeComponents>;
  banner?: JSX.Element;
  footer?: JSX.Element;

  /**
   * Support collapsing the sidebar on desktop mode
   *
   * @default true
   */
  collapsible?: boolean;
}

/** The sidebar of the layout, in a drawer on narrow screens. */
function Sidebar(props: SidebarProps): JSX.Element {
  const rest = omit(props, "footer", "banner", "collapsible", "components");
  return (
    <>
      <SidebarContent {...rest}>
        <SidebarHeader collapsible={props.collapsible} banner={props.banner} />
        <SidebarLinks components={props.components} />
        <SidebarFooter footer={props.footer} />
      </SidebarContent>
      <Drawer {...props} />
    </>
  );
}

function SidebarContent(props: ComponentProps<"aside">): JSX.Element {
  const rest = omit(props, "ref", "children", "class");
  return (
    <BaseSidebarContent>
      {(state) => (
        <>
          <div
            data-sidebar-placeholder=""
            class="sticky top-(--fd-docs-row-1) z-20 [grid-area:sidebar] pointer-events-none *:pointer-events-auto h-[calc(var(--fd-docs-height)-var(--fd-docs-row-1))] md:layout:[--fd-sidebar-width:268px] max-md:hidden"
          >
            <Show when={state.collapsed}>
              <div
                class="absolute inset-s-0 inset-y-0 w-4"
                onPointerEnter={state.onPointerEnter}
                onPointerLeave={state.onPointerLeave}
              />
            </Show>
            <aside
              id="nd-sidebar"
              {...rest}
              ref={mergeRefs(props.ref, state.ref)}
              data-collapsed={String(state.collapsed)}
              data-hovered={String(state.collapsed && state.hovered)}
              inert={state.collapsed && !state.hovered}
              onPointerEnter={state.onPointerEnter}
              onPointerLeave={state.onPointerLeave}
              class={cn(
                "absolute flex flex-col w-full inset-s-0 inset-y-0 items-end bg-fd-card text-sm border-e duration-250 *:w-(--fd-sidebar-width)",
                "transition-[width,inset-block,translate,background-color]",
                state.collapsed && [
                  "inset-y-2 rounded-xl border w-(--fd-sidebar-width)",
                  state.hovered
                    ? "shadow-lg translate-x-2 rtl:-translate-x-2"
                    : "-translate-x-(--fd-sidebar-width) rtl:translate-x-full",
                ],
                props.class,
              )}
            >
              {props.children}
            </aside>
          </div>
          <div
            data-sidebar-panel=""
            class={cn(
              "fixed flex top-[calc(--spacing(4)+var(--fd-docs-row-3))] inset-s-4 shadow-lg transition-opacity rounded-xl p-0.5 border bg-fd-muted text-fd-muted-foreground z-10",
              (!state.collapsed || state.hovered) &&
                "pointer-events-none opacity-0",
            )}
            inert={!state.collapsed || state.hovered}
          >
            <SidebarCollapseTrigger
              class={buttonVariants({
                variant: "ghost",
                size: "icon-sm",
                class: "rounded-lg",
              })}
            >
              <PanelLeft />
            </SidebarCollapseTrigger>
            <SearchTrigger class="rounded-lg" hideIfDisabled />
          </div>
        </>
      )}
    </BaseSidebarContent>
  );
}

export type { SidebarProps };
export type { SidebarProviderProps } from "@/components/sidebar/base";
export { Sidebar };
export {
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/sidebar/base";
