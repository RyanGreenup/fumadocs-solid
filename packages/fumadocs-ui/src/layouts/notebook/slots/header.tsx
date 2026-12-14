import type { ComponentProps } from "@solidjs/web";

import { ChevronDown, Languages, Sidebar as SidebarIcon } from "@lucide/solid";
import {
  createMemo,
  createSignal,
  createUniqueId,
  For,
  omit,
  onSettled,
  Show,
} from "solid-js";

import { SidebarTabsDropdown } from "@/components/sidebar/tabs/dropdown";
import { buttonVariants } from "@/components/ui/button";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { useTabsGroups, useTreePath } from "@/contexts/tree";
import { Link, usePathname } from "@/framework";
import {
  isLayoutTabActive,
  isLinkItemActive,
  type LayoutTab,
  LinkItem,
  type LinkItemType,
  type MenuItemType,
} from "@/layouts/shared";
import { cn } from "@/utils/cn";

import { useNotebookLayout } from "../client";

export function Header(props: ComponentProps<"header">) {
  const layout = useNotebookLayout();
  const { slots } = layout;
  const sidebar = createMemo(() => slots.sidebar.useSidebar());
  const top = () => layout.props.nav?.mode === "top";
  const showLayoutTabs = createMemo(
    () =>
      layout.props.tabMode === "navbar" &&
      useTabsGroups(layout.props.tabs).length > 0,
  );

  return (
    <Show
      when={!layout.props.nav?.component}
      fallback={layout.props.nav?.component}
    >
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
          <div
            class={cn(
              "items-center",
              top() && "flex flex-1",
              !top() && "hidden has-data-[collapsed=true]:md:flex max-md:flex",
            )}
          >
            {layout.props.sidebar.collapsible !== false && !top() && (
              <slots.sidebar.collapseTrigger
                class={cn(
                  buttonVariants({
                    variant: "ghost",
                    size: "icon-sm",
                  }),
                  "-ms-1.5 text-fd-muted-foreground data-[collapsed=false]:hidden max-md:hidden",
                )}
              >
                <SidebarIcon />
              </slots.sidebar.collapseTrigger>
            )}
            {slots.navTitle && (
              <slots.navTitle
                class={cn(
                  "inline-flex items-center gap-2.5 font-semibold",
                  !top() && "md:hidden",
                )}
              />
            )}
            {layout.props.nav?.children}
          </div>
          {slots.searchTrigger && (
            <slots.searchTrigger.full
              hideIfDisabled
              class={cn(
                "w-full my-auto max-md:hidden",
                top() ? "ps-2.5 rounded-xl max-w-sm" : "max-w-[240px]",
              )}
            />
          )}
          <div class="flex flex-1 items-center justify-end md:gap-2">
            <div class="flex items-center gap-6 empty:hidden max-lg:hidden">
              <For each={layout.navItems}>
                {(item) =>
                  item.type !== "icon" && <NavbarLinkItem item={item} />
                }
              </For>
            </div>
            <For each={layout.navItems}>
              {(item) =>
                item.type === "icon" && (
                  <LinkItem
                    item={item}
                    class={cn(
                      buttonVariants({ size: "icon-sm", variant: "ghost" }),
                      "text-fd-muted-foreground max-lg:hidden",
                    )}
                    aria-label={item.label}
                  >
                    {item.icon}
                  </LinkItem>
                )
              }
            </For>

            <div class="flex items-center md:hidden">
              {slots.searchTrigger && (
                <slots.searchTrigger.sm hideIfDisabled class="p-2" />
              )}
              {slots.sidebar && (
                <slots.sidebar.trigger
                  class={cn(
                    buttonVariants({
                      variant: "ghost",
                      size: "icon-sm",
                      class: "p-2 -me-1.5",
                    }),
                  )}
                >
                  <SidebarIcon />
                </slots.sidebar.trigger>
              )}
            </div>

            <div class="flex items-center gap-2 max-md:hidden">
              {slots.languageSelect && (
                <slots.languageSelect.root>
                  <Languages class="size-4.5 text-fd-muted-foreground" />
                </slots.languageSelect.root>
              )}
              {slots.themeSwitch && <slots.themeSwitch />}
              {layout.props.sidebar.collapsible !== false && top() && (
                <slots.sidebar.collapseTrigger
                  class={cn(
                    buttonVariants({
                      variant: "secondary",
                      size: "icon-sm",
                    }),
                    "text-fd-muted-foreground rounded-full -me-1.5",
                  )}
                >
                  <SidebarIcon />
                </slots.sidebar.collapseTrigger>
              )}
            </div>
          </div>
        </div>
        {showLayoutTabs() && (
          <LayoutHeaderTabs
            data-header-tabs=""
            class="overflow-x-auto border-b px-6 h-10 max-lg:hidden"
            tabs={layout.props.tabs}
          />
        )}
      </header>
    </Show>
  );
}

function LayoutHeaderTabs(
  props: ComponentProps<"div"> & { tabs: LayoutTab[] },
) {
  const pathname = usePathname();
  const tabs = createMemo(
    () =>
      useTabsGroups(props.tabs).findLast(
        (group) => typeof group.active?.root !== "string",
      )?.options,
  );
  const selected = createMemo(() => {
    const path = useTreePath();
    return (
      tabs()?.findLastIndex((item) =>
        isLayoutTabActive(item, path, pathname()),
      ) ?? -1
    );
  });
  const typedTabs = createMemo(() =>
    props.tabs.filter((tab) => typeof tab.$folder?.root === "string"),
  );

  return (
    <div
      {...omit(props, "tabs")}
      class={cn("flex flex-row items-end gap-6", props.class)}
    >
      {typedTabs().length > 0 && (
        <SidebarTabsDropdown options={typedTabs()} class="my-auto p-1" />
      )}
      <For each={tabs()}>
        {(tab, i) => (
          <Link
            {...tab.props}
            href={
              typeof tab.props?.href === "string" ? tab.props.href : tab.url
            }
            class={cn(
              "inline-flex border-b-2 border-transparent transition-colors items-center pb-1.5 font-medium gap-2 text-fd-muted-foreground text-sm text-nowrap hover:text-fd-accent-foreground",
              tab.unlisted && selected() !== i() && "hidden",
              selected() === i() && "border-fd-primary text-fd-primary",
              tab.props?.class,
            )}
          >
            {tab.title}
          </Link>
        )}
      </For>
    </div>
  );
}

function NavbarLinkItem(props: { item: LinkItemType }) {
  return (
    <Show when={props.item} keyed>
      {(item) => {
        if (item.type === "custom") return item.children;
        if (item.type === "menu") return <NavbarLinkItemMenu item={item} />;
        return (
          <LinkItem
            item={item}
            class="text-sm text-fd-muted-foreground transition-colors hover:text-fd-accent-foreground data-[active=true]:text-fd-primary"
          >
            {item.text}
          </LinkItem>
        );
      }}
    </Show>
  );
}

function NavbarLinkItemMenu(props: { item: MenuItemType }) {
  const [open, setOpen] = createSignal(false);
  const pathname = usePathname();
  const linkId = createUniqueId();
  let timeout: number | undefined;
  let freezeUntil = 0;
  onSettled(() => () => window.clearTimeout(timeout));

  function delaySetOpen(value: boolean) {
    window.clearTimeout(timeout);
    timeout = window.setTimeout(() => {
      setOpen(value);
      freezeUntil = Date.now() + 300;
    }, 50);
  }
  function onPointerEnter(e: PointerEvent) {
    if (e.pointerType !== "touch") delaySetOpen(true);
  }
  function onPointerLeave(e: PointerEvent) {
    if (e.pointerType !== "touch") delaySetOpen(false);
  }

  return (
    <Popover
      open={open()}
      onOpenChange={(value) => {
        if (Date.now() >= freezeUntil) setOpen(value);
      }}
    >
      <div
        class="inline-flex items-center gap-1.5 p-1 rounded-md text-sm text-fd-muted-foreground transition-colors has-data-[active=true]:text-fd-primary data-open:text-fd-accent-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-fd-ring"
        data-open={open() ? "" : undefined}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
      >
        {props.item.url && (
          <Link
            id={linkId}
            href={props.item.url}
            external={props.item.external}
            data-active={String(isLinkItemActive(props.item, pathname()))}
          >
            {props.item.text}
          </Link>
        )}
        <PopoverTrigger
          class="inline-flex items-center gap-1.5 data-open:text-fd-accent-foreground"
          aria-labelledby={props.item.url ? linkId : undefined}
        >
          {!props.item.url && props.item.text}
          <ChevronDown class="size-3" />
        </PopoverTrigger>
      </div>
      <PopoverContent
        class="flex flex-col p-1 text-fd-muted-foreground text-start"
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
      >
        <For each={props.item.items}>
          {(child) =>
            child.type === "custom" ? (
              child.children
            ) : (
              <LinkItem
                item={child}
                class="inline-flex items-center gap-2 rounded-md p-2 transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground data-[active=true]:text-fd-primary [&_svg]:size-4"
                onClick={() => {
                  if ("ontouchstart" in window || navigator.maxTouchPoints > 0)
                    setOpen(false);
                }}
              >
                {child.icon}
                {child.text}
              </LinkItem>
            )
          }
        </For>
      </PopoverContent>
    </Popover>
  );
}
