import type { JSX, ComponentProps } from "@solidjs/web";

import { Languages } from "@lucide/solid";
import { dynamic } from "@solidjs/web";
import { omit, Show, For } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { useSearchContext } from "@/contexts/search";
import { LinkItem } from "@/layouts/shared";
import { cn } from "@/utils/cn";

import { useFluxLayout } from "./context";

/** The language, search, sidebar and theme buttons of the navigation panel. */
function PanelTools(): JSX.Element {
  const { slots } = useFluxLayout();
  const Trigger = dynamic(() => slots.sidebar.trigger);
  return (
    <>
      <Show when={slots.languageSelect} keyed>
        {(languageSelect) => (
          <languageSelect.root>
            <Languages class="size-4.5" />
          </languageSelect.root>
        )}
      </Show>
      <Show when={slots.searchTrigger} keyed>
        {(searchTrigger) => (
          <searchTrigger.sm hideIfDisabled class="rounded-lg" />
        )}
      </Show>
      <Trigger
        class={buttonVariants({
          variant: "ghost",
          size: "icon-sm",
          class: "overflow-hidden",
        })}
      />
      <Show when={slots.themeSwitch} keyed>
        {(ThemeSwitch) => (
          <ThemeSwitch class="p-1 h-full ms-1 rounded-xl bg-fd-muted *:rounded-lg" />
        )}
      </Show>
    </>
  );
}

/** The icon links of the navigation panel. */
function PanelLinks(): JSX.Element {
  const layout = useFluxLayout();
  return (
    <For each={layout.menuItems.filter((item) => item.type === "icon")}>
      {(item) => (
        <LinkItem
          item={item}
          class={buttonVariants({
            size: "icon-sm",
            variant: "ghost",
          })}
          aria-label={item.label}
        >
          {item.icon}
        </LinkItem>
      )}
    </For>
  );
}

interface NavigationPanelProps {
  head: JSX.Element;
  tabDropdown: JSX.Element;
  tool: JSX.Element;
  link: JSX.Element;
}

/**
 * The panel at the bottom of the layout, which holds its title, tabs, links
 * and tools.
 */
function NavigationPanel(
  props: NavigationPanelProps &
    Omit<ComponentProps<"div">, "children"> & {
      children?: (defaultChildren: JSX.Element) => JSX.Element;
    },
): JSX.Element {
  const search = useSearchContext();
  const content = (): JSX.Element => (
    <>
      <div class="flex flex-row items-center ps-2.5 p-1 gap-2 min-h-11">
        {props.head}
        <div id="flux-layout-slot" class="flex-1" />
      </div>
      <div class="flex flex-row gap-1.5 overflow-x-auto overflow-y-hidden p-2 sm:p-1">
        <div class="flex flex-row items-center gap-2 min-w-0 flex-1">
          {props.tabDropdown}
        </div>
        <div class="flex flex-row items-center text-fd-muted-foreground border-x px-0.5 empty:hidden">
          {props.link}
        </div>
        <div class="flex flex-row items-center text-fd-muted-foreground empty:hidden">
          {props.tool}
        </div>
      </div>
    </>
  );
  const rest = omit(props, "head", "tabDropdown", "link", "tool", "children");
  return (
    <div
      data-flux-navigation-panel=""
      {...rest}
      class={cn(
        "fixed left-0 right-0 bottom-0 mx-auto z-40 bg-fd-popover text-fd-popover-foreground border-t shadow-lg transition-[translate,scale,opacity] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1),cubic-bezier(0.34,1.56,0.64,1),cubic-bezier(0.25,0.1,0.35,1)] motion-reduce:transition-none sm:bottom-6 sm:rounded-2xl sm:border sm:max-w-[380px]",
        search.open && "translate-y-5 scale-90 opacity-80",
        props.class,
      )}
    >
      {props.children ? props.children(content()) : content()}
    </div>
  );
}

export type { NavigationPanelProps };
export { PanelTools, PanelLinks, NavigationPanel };
