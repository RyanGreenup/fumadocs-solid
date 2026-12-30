import type { ComponentProps, JSX } from "@solidjs/web";

import { Languages, Sidebar as SidebarIcon } from "@lucide/solid";
import { createMemo, For, Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { useTabsGroups } from "@/contexts/tree";
import { LinkItem } from "@/layouts/shared";
import { cn } from "@/utils/cn";

import { useNotebookLayout } from "../context";
import { LayoutHeaderTabs } from "../header-tabs";
import { NavbarLinkItem } from "../navbar-links";

/** The title and the sidebar trigger at the start of the navbar. */
function HeaderStart(props: { top: boolean }): JSX.Element {
  const layout = useNotebookLayout();
  const { slots } = layout;
  return (
    <div
      class={cn(
        "items-center",
        props.top && "flex flex-1",
        !props.top && "hidden has-data-[collapsed=true]:md:flex max-md:flex",
      )}
    >
      <Show when={layout.props.sidebar.collapsible !== false && !props.top}>
        <slots.sidebar.collapseTrigger
          class={cn(
            buttonVariants({ variant: "ghost", size: "icon-sm" }),
            "-ms-1.5 text-fd-muted-foreground data-[collapsed=false]:hidden max-md:hidden",
          )}
        >
          <SidebarIcon />
        </slots.sidebar.collapseTrigger>
      </Show>
      <Show when={slots.navTitle}>
        <slots.navTitle
          class={cn(
            "inline-flex items-center gap-2.5 font-semibold",
            !props.top && "md:hidden",
          )}
        />
      </Show>
      {layout.props.nav?.children}
    </div>
  );
}

/** The text links and icon links of the navbar on wide screens. */
function HeaderLinks(): JSX.Element {
  const layout = useNotebookLayout();
  return (
    <>
      <div class="flex items-center gap-6 empty:hidden max-lg:hidden">
        <For each={layout.navItems}>
          {(item) => (
            <Show when={item.type === "icon" ? undefined : item} keyed>
              {(link) => <NavbarLinkItem item={link} />}
            </Show>
          )}
        </For>
      </div>
      <For each={layout.navItems}>
        {(item) => (
          <Show when={item.type === "icon" ? item : undefined} keyed>
            {(link) => (
              <LinkItem
                item={link}
                class={cn(
                  buttonVariants({ size: "icon-sm", variant: "ghost" }),
                  "text-fd-muted-foreground max-lg:hidden",
                )}
                aria-label={link.label}
              >
                {link.icon}
              </LinkItem>
            )}
          </Show>
        )}
      </For>
    </>
  );
}

/** The search and sidebar buttons on narrow screens, or the language, theme and sidebar buttons on wider ones. */
function HeaderActions(props: { top: boolean }): JSX.Element {
  const layout = useNotebookLayout();
  const { slots } = layout;
  return (
    <>
      <div class="flex items-center md:hidden">
        <Show when={slots.searchTrigger} keyed>
          {(searchTrigger) => <searchTrigger.sm hideIfDisabled class="p-2" />}
        </Show>
        <Show when={slots.sidebar}>
          <slots.sidebar.trigger
            class={buttonVariants({
              variant: "ghost",
              size: "icon-sm",
              class: "p-2 -me-1.5",
            })}
          >
            <SidebarIcon />
          </slots.sidebar.trigger>
        </Show>
      </div>

      <div class="flex items-center gap-2 max-md:hidden">
        <Show when={slots.languageSelect} keyed>
          {(languageSelect) => (
            <languageSelect.root>
              <Languages class="size-4.5 text-fd-muted-foreground" />
            </languageSelect.root>
          )}
        </Show>
        <Show when={slots.themeSwitch} keyed>
          {(ThemeSwitch) => <ThemeSwitch />}
        </Show>
        <Show when={layout.props.sidebar.collapsible !== false && props.top}>
          <slots.sidebar.collapseTrigger
            class={cn(
              buttonVariants({ variant: "secondary", size: "icon-sm" }),
              "text-fd-muted-foreground rounded-full -me-1.5",
            )}
          >
            <SidebarIcon />
          </slots.sidebar.collapseTrigger>
        </Show>
      </div>
    </>
  );
}

/** The navbar of the layout, with its tabs when they belong there. */
function Header(props: ComponentProps<"header">): JSX.Element {
  const layout = useNotebookLayout();
  const { slots } = layout;
  const sidebar = createMemo(() => slots.sidebar.useSidebar());
  const top = (): boolean => layout.props.nav?.mode === "top";
  const showLayoutTabs = createMemo(
    () =>
      layout.props.tabMode === "navbar" &&
      useTabsGroups(layout.props.tabs).length > 0,
  );

  return (
    <Show
      when={layout.props.nav?.component}
      fallback={
        <header
          id="nd-subnav"
          data-transparent={String(layout.isNavTransparent && !sidebar().open)}
          {...props}
          class={cn(
            "sticky [grid-area:header] flex flex-col top-(--fd-docs-row-1) z-10 backdrop-blur-sm transition-colors data-[transparent=false]:bg-fd-background/80 layout:[--fd-header-height:--spacing(14)]",
            showLayoutTabs() && "lg:layout:[--fd-header-height:--spacing(24)]",
            props.class,
          )}
        >
          <div
            data-header-body=""
            class={cn("flex border-b px-4 gap-2 h-14", top() && "md:px-6")}
          >
            <HeaderStart top={top()} />
            <Show when={slots.searchTrigger} keyed>
              {(searchTrigger) => (
                <searchTrigger.full
                  hideIfDisabled
                  class={cn(
                    "w-full my-auto max-md:hidden",
                    top() ? "ps-2.5 rounded-xl max-w-sm" : "max-w-[240px]",
                  )}
                />
              )}
            </Show>
            <div class="flex flex-1 items-center justify-end md:gap-2">
              <HeaderLinks />
              <HeaderActions top={top()} />
            </div>
          </div>
          <Show when={showLayoutTabs()}>
            <LayoutHeaderTabs
              data-header-tabs=""
              class="overflow-x-auto border-b px-6 h-10 max-lg:hidden"
              tabs={layout.props.tabs}
            />
          </Show>
        </header>
      }
    >
      {layout.props.nav?.component}
    </Show>
  );
}

export { Header };
