import type { ComponentProps, JSX } from "@solidjs/web";

import { PanelLeft } from "@lucide/solid";
import { dynamicComponent, Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";

import { useDocsLayout } from "../context";

/** The navbar of the layout on narrow screens. */
export function Header(props: ComponentProps<"header">): JSX.Element {
  const layout = useDocsLayout();
  const NavTitle = dynamicComponent(() => layout.slots.navTitle);
  const Search = dynamicComponent(() => {
    const trigger = layout.slots.searchTrigger;
    return trigger !== false && trigger.sm;
  });
  const Trigger = dynamicComponent(() => layout.slots.sidebar.trigger);

  return (
    <Show
      when={layout.props.nav?.component}
      fallback={
        <header
          id="nd-subnav"
          data-transparent={String(layout.isNavTransparent)}
          {...props}
          class={cn(
            "[grid-area:header] sticky top-(--fd-docs-row-1) z-30 flex items-center ps-4 pe-2.5 border-b transition-colors backdrop-blur-sm h-(--fd-header-height) md:hidden max-md:layout:[--fd-header-height:--spacing(14)] data-[transparent=false]:bg-fd-background/80",
            props.class,
          )}
        >
          <NavTitle class="inline-flex items-center gap-2.5 font-semibold" />
          <div class="flex-1">{layout.props.nav?.children}</div>
          <Search hideIfDisabled class="p-2" />
          <Trigger
            class={buttonVariants({
              variant: "ghost",
              size: "icon-sm",
              class: "p-2",
            })}
          >
            <PanelLeft />
          </Trigger>
        </header>
      }
    >
      {layout.props.nav?.component}
    </Show>
  );
}
