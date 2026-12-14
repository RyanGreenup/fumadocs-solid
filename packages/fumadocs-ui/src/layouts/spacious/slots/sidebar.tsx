import {
  CheckIcon,
  ChevronsUpDownIcon,
  LanguagesIcon,
  MessageCircleIcon,
  SidebarIcon,
} from "@lucide/solid";
import { dynamic, type ComponentProps } from "@solidjs/web";
import { Button } from "@ui-sdk/solid/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/solid/menu";
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@ui-sdk/solid/scroll-area";
import { createMemo, For, omit, onSettled, Show } from "solid-js";

import * as Base from "@/components/sidebar/base";
import { createLinkItemRenderer } from "@/components/sidebar/link-item";
import { createPageTreeRenderer } from "@/components/sidebar/page-tree";
import { buttonVariants } from "@/components/ui/button";
import { useTabsGroups, useTreePath } from "@/contexts/tree";
import { Link, usePathname } from "@/framework";
import { isLayoutTabActive, type LayoutTab, LinkItem } from "@/layouts/shared";
import { cn } from "@/utils/cn";
import { cva } from "@/utils/cva";
import { t } from "@/utils/t";

import { useSpaciousLayout } from "..";

export type SidebarProviderProps = Omit<
  Base.SidebarProviderProps,
  "collapsible"
>;
export type SidebarProps = ComponentProps<"aside">;

const itemVariants = cva(
  "relative flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-start wrap-anywhere outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-fd-ring [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      active: {
        true: "bg-fd-primary/10 text-fd-primary",
        false: "text-fd-muted-foreground hover:text-fd-accent-foreground",
      },
    },
    defaultVariants: { active: false },
  },
);

function ActiveLine() {
  return <span class="absolute -start-1 inset-y-2 w-px bg-fd-primary" />;
}

export function SidebarProvider(props: SidebarProviderProps) {
  return <Base.SidebarProvider {...props} />;
}

export function Sidebar(props: SidebarProps) {
  const sidebar = Base.useSidebar();
  const { slots } = useSpaciousLayout();
  const Title = dynamic(() => slots.navTitle);
  return (
    <Show when={sidebar.mode === "full"}>
      <aside
        id="nd-sidebar"
        data-collapsed={String(sidebar.collapsed)}
        inert={sidebar.collapsed}
        class={cn(
          "[grid-area:sidebar] sticky top-(--fd-banner-height,0px) z-20 flex h-(--fd-layout-height) overflow-clip text-sm md:layout:[--fd-sidebar-width:268px] max-md:hidden",
          // keep a gutter in place of the collapsed sidebar
          sidebar.collapsed && "md:layout:[--fd-sidebar-col:--spacing(2)]",
          props.class,
        )}
        {...omit(props, "class")}
      >
        <div
          class={cn(
            "flex flex-col shrink-0 w-(--fd-sidebar-width) transition-[opacity,translate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
            sidebar.collapsed && "-translate-x-3 opacity-0 rtl:translate-x-3",
          )}
        >
          <div class="flex items-center gap-2 h-(--fd-header-height) my-2 ps-5.5 pe-3">
            <Title class="inline-flex items-center gap-2 min-w-0 me-auto text-[0.9375rem] font-semibold" />
            <Base.SidebarCollapseTrigger
              class={cn(
                buttonVariants({ variant: "ghost", size: "icon-sm" }),
                "size-8 text-fd-muted-foreground",
              )}
            >
              <SidebarIcon />
            </Base.SidebarCollapseTrigger>
          </div>
          <div class="flex flex-col gap-2 px-3 empty:hidden">
            <TabsMenus />
            {slots.searchTrigger && (
              <slots.searchTrigger.full
                hideIfDisabled
                class="h-10 gap-3 rounded-xl ps-[calc(--spacing(2.5)-1px)] pe-2 [&_svg]:shrink-0"
              />
            )}
          </div>
          <SidebarViewport />
        </div>
      </aside>
    </Show>
  );
}

export function SidebarDrawer() {
  const sidebar = Base.useSidebar();
  const layout = useSpaciousLayout();
  const { slots } = layout;
  return (
    <Base.SidebarDrawer>
      <Base.SidebarDrawerOverlay class="backdrop-blur-xs" />
      <Base.SidebarDrawerContent class="flex flex-col gap-0 p-0 w-[85%] max-w-95 text-[0.9375rem] bg-fd-background border-s shadow-lg">
        <div class="flex items-center gap-1.5 h-(--fd-header-height) ps-3.5 pe-2.5 text-fd-muted-foreground">
          <div class="flex flex-1">
            <For each={layout.menuItems}>
              {(item) =>
                item.type === "icon" && (
                  <LinkItem
                    item={item}
                    aria-label={item.label}
                    class={buttonVariants({
                      variant: "ghost",
                      size: "icon-sm",
                      class: "p-2",
                    })}
                  >
                    {item.icon}
                  </LinkItem>
                )
              }
            </For>
          </div>
          {slots.languageSelect && (
            <slots.languageSelect.root>
              <LanguagesIcon class="size-4.5" />
              <slots.languageSelect.text />
            </slots.languageSelect.root>
          )}
          {slots.themeSwitch && <slots.themeSwitch class="p-0" />}
          <Base.SidebarTrigger
            class={buttonVariants({
              variant: "ghost",
              size: "icon-sm",
              class: "p-2",
            })}
          >
            <SidebarIcon />
          </Base.SidebarTrigger>
        </div>
        <div class="flex flex-col gap-2 px-3 empty:hidden">
          <TabsMenus />
          {layout.props.aiChat && (
            <Button
              type="button"
              class={cn(itemVariants(), "hover:bg-fd-accent/60")}
              onClick={() => {
                sidebar.setOpen(false);
                layout.props.aiChat?.onOpenChange(true);
              }}
            >
              <MessageCircleIcon />
              {t("Ask AI")}
            </Button>
          )}
        </div>
        <SidebarViewport />
      </Base.SidebarDrawerContent>
    </Base.SidebarDrawer>
  );
}

function TabsMenus() {
  const layout = useSpaciousLayout();
  const groups = createMemo(() => useTabsGroups(layout.props.tabs));
  const start = createMemo(() =>
    Math.max(
      0,
      groups().findLastIndex((group) => typeof group.active?.root !== "string"),
    ),
  );

  return (
    <Show when={start() < groups().length}>
      <div class="flex flex-col rounded-xl border bg-fd-secondary/50 overflow-clip">
        <For each={groups()}>
          {(group, i) =>
            i() >= start() && (
              <TabsMenu
                options={group.options}
                class={i() > start() ? "border-t" : undefined}
              />
            )
          }
        </For>
      </div>
    </Show>
  );
}

function TabsMenu(props: { options: LayoutTab[]; class?: string }) {
  const pathname = usePathname();
  const selected = createMemo(() => {
    const path = useTreePath();
    return props.options.findLast((tab) =>
      isLayoutTabActive(tab, path, pathname()),
    );
  });

  return (
    <Menu>
      <MenuTrigger
        class={cn(
          "flex w-full h-10 items-center gap-3 ps-[calc(--spacing(2.5)-1px)] pe-2.5 text-start font-medium outline-hidden transition-colors hover:bg-fd-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fd-ring data-open:bg-fd-accent [&_svg]:size-4 [&_svg]:shrink-0",
          props.class,
        )}
      >
        <Show when={selected()}>{(tab) => <TabIcon tab={tab()} />}</Show>
        <span
          class={cn(
            "flex-1 truncate",
            !selected() && "text-fd-muted-foreground",
          )}
        >
          {selected()?.title ?? t("Layout Tab", { note: "layout tab trigger" })}
        </span>
        <ChevronsUpDownIcon class="size-3.5! text-fd-muted-foreground" />
      </MenuTrigger>
      <MenuContent
        align="start"
        sideOffset={8}
        alignOffset={-4}
        class="z-50 flex flex-col w-[calc(var(--anchor-width)+--spacing(2))] max-h-(--available-height) overflow-y-auto p-1 rounded-xl border bg-fd-popover text-sm text-fd-popover-foreground shadow-lg outline-hidden origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] data-starting-style:opacity-0 data-starting-style:scale-95 data-ending-style:opacity-0 data-ending-style:scale-97 data-ending-style:duration-100 motion-reduce:transition-none"
      >
        <For each={props.options}>
          {(tab) => (
            <Show when={!tab.unlisted || tab === selected()}>
              <MenuItem
                render={(attrs) => (
                  <Link {...tab.props} {...attrs} href={tab.url} />
                )}
                class={cn(
                  "flex w-full min-h-9 items-start gap-3 rounded-lg px-[calc(--spacing(2.5)-1px)] py-2 text-start outline-hidden transition-colors duration-100 data-highlighted:bg-fd-accent data-highlighted:text-fd-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0",
                  tab.props?.class,
                )}
              >
                <TabIcon tab={tab} class="mt-0.5" />
                <span class="flex flex-col flex-1 min-w-0">
                  <span class="truncate font-medium">{tab.title}</span>
                  {tab.description && (
                    <span class="truncate text-xs text-fd-muted-foreground">
                      {tab.description}
                    </span>
                  )}
                </span>
                {tab === selected() && (
                  <CheckIcon class="mt-0.5 text-fd-primary" />
                )}
              </MenuItem>
            </Show>
          )}
        </For>
      </MenuContent>
    </Menu>
  );
}

function TabIcon(props: { tab: LayoutTab; class?: string }) {
  return (
    <span
      class={cn(
        "flex items-center justify-center shrink-0 size-4 font-medium",
        !props.tab.icon &&
          "rounded bg-fd-muted text-[10px] text-fd-muted-foreground",
        props.class,
      )}
    >
      {props.tab.icon ??
        (typeof props.tab.title === "string"
          ? props.tab.title.charAt(0)
          : null)}
    </span>
  );
}

function SidebarViewport() {
  const layout = useSpaciousLayout();
  const links = createMemo(() =>
    layout.menuItems.filter((item) => item.type !== "icon"),
  );
  let area: HTMLDivElement;
  onSettled(() => follow(area));
  return (
    <ScrollArea class="min-h-0 flex-1 mt-2">
      <ScrollAreaViewport class="size-full overscroll-contain px-3 pt-4 pb-8 mask-t-from-[calc(100%-16px)] mask-b-from-[calc(100%-32px)]">
        <ScrollAreaContent
          ref={(el) => {
            area = el;
          }}
          class="relative flex flex-col"
        >
          {/* inset to keep apart from the background of active item */}
          <div
            aria-hidden="true"
            class="absolute top-0 left-0 py-0.5 rounded-lg bg-fd-accent/60 bg-clip-content opacity-0 pointer-events-none transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:transition-[translate,width,height,opacity]"
          />
          <For each={links()}>
            {(item, i) => (
              <SidebarLinkItem
                item={item}
                class={cn(i() === links().length - 1 && "mb-6")}
              />
            )}
          </For>
          <div class="flex flex-col">
            <SidebarPageTree />
          </div>
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar
        class={(s) =>
          cn(
            "flex w-1.5 py-2 select-none transition-opacity",
            !s.hovering && "opacity-0",
          )
        }
      >
        <ScrollAreaThumb class="flex-1 rounded-full bg-fd-border" />
      </ScrollAreaScrollbar>
    </ScrollArea>
  );
}

/** a soft block glides to the item under the mouse or keyboard focus */
function follow(area: HTMLDivElement) {
  const block = area.firstElementChild;
  if (!(block instanceof HTMLElement)) return;
  let current: Element | null = null;

  const show = (item: Element | null) => {
    if (item === current) return;
    // glide between items, appear in place when coming from outside
    block.style.transitionProperty = current ? "" : "opacity";
    current = item;
    if (!item) {
      block.style.opacity = "0";
      return;
    }

    const rect = item.getBoundingClientRect();
    const origin = area.getBoundingClientRect();
    block.style.translate = `${rect.left - origin.left}px ${rect.top - origin.top}px`;
    block.style.width = `${rect.width}px`;
    block.style.height = `${rect.height}px`;
    // the active item has its own background
    block.style.opacity = item.matches("[data-active=true]") ? "0" : "1";
  };
  const itemOf = (target: EventTarget | null) =>
    target instanceof Element ? target.closest("a[href], button") : null;

  const controller = new AbortController();
  const { signal } = controller;
  area.addEventListener(
    "pointerover",
    (e) => {
      const item = itemOf(e.target);
      // hold the position over separators and gaps
      if (item && e.pointerType === "mouse") show(item);
    },
    { signal },
  );
  area.addEventListener("pointerleave", () => show(null), { signal });
  area.addEventListener(
    "focusin",
    (e) => {
      if (e.target instanceof Element && e.target.matches(":focus-visible"))
        show(itemOf(e.target));
    },
    { signal },
  );
  area.addEventListener(
    "focusout",
    () => {
      if (!area.matches(":hover")) show(null);
    },
    { signal },
  );
  return () => controller.abort();
}

function SidebarSeparator(props: ComponentProps<"p">) {
  const depth = Base.useFolderDepth();
  return (
    <Base.SidebarSeparator
      {...props}
      class={cn(
        "mb-1.5 px-2.5 text-xs font-medium text-fd-muted-foreground [&_svg]:size-3.5 [&_svg]:shrink-0",
        depth > 0 && "mt-4 first:mt-1",
        props.class,
      )}
    />
  );
}

function SidebarItem(props: ComponentProps<typeof Base.SidebarItem>) {
  const depth = Base.useFolderDepth();
  return (
    <Base.SidebarItem
      {...props}
      class={cn(itemVariants({ active: props.active }), props.class)}
    >
      {props.active && depth > 0 && <ActiveLine />}
      {props.children}
    </Base.SidebarItem>
  );
}

function SidebarFolderTrigger(
  props: ComponentProps<typeof Base.SidebarFolderTrigger>,
) {
  return (
    <Base.SidebarFolderTrigger
      {...props}
      class={cn(itemVariants(), "[&>[data-icon]]:size-3.5")}
    />
  );
}

function SidebarFolderLink(
  props: ComponentProps<typeof Base.SidebarFolderLink>,
) {
  const depth = Base.useFolderDepth();
  return (
    <Base.SidebarFolderLink
      {...props}
      class={cn(
        itemVariants({ active: props.active }),
        "[&>[data-icon]]:size-3.5",
        props.class,
      )}
    >
      {props.active && depth > 1 && <ActiveLine />}
      {props.children}
    </Base.SidebarFolderLink>
  );
}

function SidebarFolderContent(
  props: ComponentProps<typeof Base.SidebarFolderContent>,
) {
  return (
    <Base.SidebarFolderContent
      {...props}
      class="relative flex flex-col ms-3 ps-1"
    >
      <span class="absolute start-0 inset-y-1 w-px bg-fd-border" />
      {props.children}
    </Base.SidebarFolderContent>
  );
}

const SidebarPageTree = createPageTreeRenderer({
  SidebarFolder: Base.SidebarFolder,
  SidebarFolderContent,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
  SidebarSeparator,
});

const SidebarLinkItem = createLinkItemRenderer({
  SidebarFolder: Base.SidebarFolder,
  SidebarFolderContent,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
});
