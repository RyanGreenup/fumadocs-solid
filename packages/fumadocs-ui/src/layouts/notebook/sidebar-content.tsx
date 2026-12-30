import type { ComponentProps, JSX } from "@solidjs/web";

import { omit, Show } from "solid-js";

import { SidebarContent as BaseSidebarContent } from "@/components/sidebar/base";
import { cn } from "@/utils/cn";
import { mergeRefs } from "@/utils/merge-refs";

import { useNotebookLayout } from "./context";

/** The desktop sidebar, which slides in on hover while it is collapsed. */
export function SidebarContent(props: ComponentProps<"aside">): JSX.Element {
  const layout = useNotebookLayout();
  const auto = (): boolean => layout.props.nav?.mode !== "top";
  const rest = omit(props, "ref");
  return (
    <BaseSidebarContent>
      {(state) => (
        <div
          data-sidebar-placeholder=""
          class={cn(
            "sticky z-20 [grid-area:sidebar] pointer-events-none *:pointer-events-auto md:layout:[--fd-sidebar-width:268px] max-md:hidden",
            auto()
              ? "top-(--fd-docs-row-1) h-[calc(var(--fd-docs-height)-var(--fd-docs-row-1))]"
              : "top-(--fd-docs-row-2) h-[calc(var(--fd-docs-height)-var(--fd-docs-row-2))]",
          )}
        >
          <Show when={state.collapsed}>
            <div
              class="absolute start-0 inset-y-0 w-4"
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
              "absolute flex flex-col w-full start-0 inset-y-0 items-end text-sm duration-250 *:w-(--fd-sidebar-width)",
              "transition-[width,inset-block,translate,background-color]",
              auto() && "bg-fd-card border-e",
              state.collapsed && [
                "inset-y-2 rounded-xl bg-fd-card border w-(--fd-sidebar-width)",
                state.hovered
                  ? "shadow-lg translate-x-2 rtl:-translate-x-2"
                  : "-translate-x-(--fd-sidebar-width) rtl:translate-x-full",
              ],
              props.class,
            )}
          />
        </div>
      )}
    </BaseSidebarContent>
  );
}
