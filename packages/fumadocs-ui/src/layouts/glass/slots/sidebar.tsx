import type * as PageTree from "fumadocs-core/page-tree";

import {
  ChevronDown,
  ChevronsUpDown,
  LanguagesIcon,
  MessageCircleIcon,
  SidebarIcon,
  XIcon,
} from "@lucide/solid";
import { dynamic, type ComponentProps, type JSX } from "@solidjs/web";
import { Button } from "@ui-sdk/solid/button";
import {
  createDrawerController,
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
} from "@ui-sdk/solid/drawer";
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@ui-sdk/solid/scroll-area";
import {
  createContext,
  createMemo,
  createSignal,
  createUniqueId,
  flush,
  For,
  omit,
  Show,
  useContext,
} from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useTreeContext, useTreePath } from "@/contexts/tree";
import { Link, usePathname } from "@/framework";
import {
  type IconItemType,
  isLinkItemActive,
  type LinkItemType,
} from "@/layouts/shared";
import { cn } from "@/utils/cn";
import { cva } from "@/utils/cva";
import { useHotKey } from "@/utils/hotkey";
import { t } from "@/utils/t";

import { useGlassLayout } from "..";
import { LayoutTabsDropdown } from "../layout-tabs";

export const drawerController = createDrawerController<unknown, unknown>();

const itemTriggerVariants = cva(
  "inline-flex items-center gap-2 rounded-lg px-2.5 py-2 md:py-1.5 [&_svg]:size-4 outline-hidden focus-visible:ring-2 focus-visible:ring-fd-ring",
  {
    variants: {
      active: {
        true: "bg-fd-primary/10 text-fd-primary",
        false:
          "text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground",
      },
    },
  },
);

export interface SidebarProviderProps {
  /** @default true */
  collapsible?: boolean;
  children: JSX.Element;
}

const Context = createContext<{
  collapsible: boolean;
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
}>();

export function SidebarProvider(props: SidebarProviderProps) {
  const [collapsed, setCollapsed] = createSignal(false);
  const sidebar = {
    get collapsible() {
      return props.collapsible ?? true;
    },
    get collapsed() {
      return collapsed();
    },
    setCollapsed(value: boolean) {
      collapseWithFocus(() => setCollapsed(value));
    },
  };

  useHotKey(
    (e) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.key !== "b")
        return;
      e.preventDefault();
      sidebar.setCollapsed(!sidebar.collapsed);
    },
    {
      get enabled() {
        return sidebar.collapsible;
      },
      ignoreTyping: true,
    },
  );

  return <Context value={sidebar}>{props.children}</Context>;
}

/** applies a collapse change, the focus moves to the visible sidebar trigger when the change hid the focused element */
function collapseWithFocus(update: () => void) {
  const active = document.activeElement;
  update();
  flush();
  if (active && (!active.isConnected || active.matches("[inert] *")))
    document
      .querySelector<HTMLElement>('[aria-controls="nd-sidebar"]:not([inert] *)')
      ?.focus();
}

export function useSidebar() {
  return useContext(Context);
}

export interface SidebarDrawerProps {
  contentProps?: ComponentProps<"div">;
}

export function SidebarDrawer(props: SidebarDrawerProps) {
  const layout = useGlassLayout();
  const { slots } = layout;
  const Title = dynamic(() => slots.navTitle);
  return (
    <Drawer controller={slots.sidebar.drawerController} side="end">
      <DrawerBackdrop class="fixed inset-0 bg-fd-overlay backdrop-blur-sm" />
      <DrawerContent
        id="nd-mobile-sidebar"
        class="flex flex-col w-[360px] h-full max-w-[calc(100vw-3rem)] border-l bg-fd-background text-fd-foreground text-[0.9375rem] outline-hidden shadow-md"
      >
        <div
          {...props.contentProps}
          class={cn(
            "flex flex-col min-h-0 flex-1 overflow-y-auto overscroll-contain px-3",
            props.contentProps?.class,
          )}
        >
          <div class="sticky flex flex-col gap-2 top-0 pt-4 pb-2 bg-fd-background shadow-lg shadow-fd-background">
            <div class="flex items-center gap-1.5 ps-2.5">
              <DrawerTitle
                render={(attrs) => (
                  <Title
                    {...attrs}
                    class="flex items-center font-semibold gap-2 flex-1"
                  />
                )}
              />
              {layout.props.aiChat && (
                <Button
                  class={cn(
                    buttonVariants({ variant: "secondary", size: "sm" }),
                    "rounded-full h-8 gap-1.5",
                  )}
                  onClick={() => {
                    layout.props.aiChat?.onOpenChange(
                      !layout.props.aiChat.open,
                    );
                    slots.sidebar.drawerController.close();
                  }}
                >
                  <MessageCircleIcon class="size-4 text-fd-muted-foreground" />
                  {t("Ask AI", { note: "AI chat button" })}
                </Button>
              )}
              <DrawerClose
                aria-label={t("Close Sidebar", { note: "aria-label" })}
                class={cn(
                  buttonVariants({ variant: "secondary", size: "icon-sm" }),
                  "rounded-full",
                )}
              >
                <XIcon />
              </DrawerClose>
            </div>
            {slots.languageSelect && (
              <slots.languageSelect.root
                variant="secondary"
                class="px-2.5 gap-2 rounded-lg"
              >
                <LanguagesIcon class="size-4 text-fd-muted-foreground shrink-0" />
                <slots.languageSelect.text />
                <ChevronsUpDown class="ms-auto size-3.5 text-fd-muted-foreground shrink-0" />
              </slots.languageSelect.root>
            )}
          </div>
          <div class="flex flex-col py-2 flex-1">
            <SidebarItems />
          </div>
          <div class="flex items-center sticky bottom-0 bg-fd-background px-1 pt-2 pb-4 border-t mt-2 empty:hidden">
            <IconLinks />
            {slots.themeSwitch && <slots.themeSwitch class="p-0 ms-auto" />}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

export type SidebarProps = ComponentProps<"aside">;

export function Sidebar(props: SidebarProps) {
  const layout = useGlassLayout();
  const sidebar = useSidebar();
  const Title = dynamic(() => layout.slots.navTitle);
  return (
    <aside
      id="nd-sidebar"
      inert={sidebar.collapsed}
      class={cn(
        "sticky flex flex-col transition-transform [grid-area:left] my-2 ms-2 z-30 top-2 border rounded-2xl bg-fd-popover/80 text-fd-popover-foreground text-sm backdrop-blur-sm shadow-sm h-[calc(100dvh---spacing(4))] max-md:hidden md:layout:[--fd-left-width:280px]",
        sidebar.collapsed &&
          "w-[calc(280px---spacing(2))] -translate-x-[280px] md:layout:[--fd-left-width:0px]",
        props.class,
      )}
      {...omit(props, "class", "children")}
    >
      <div class="flex items-start gap-1 pt-4 ps-4.5 pe-3.5 empty:hidden">
        <Title class="flex text-sm items-center font-semibold gap-2 me-auto" />
        <div class="flex -mt-1.5 -me-1.5 empty:hidden">
          <IconLinks />
          {sidebar.collapsible && (
            <Button
              aria-label={t("Hide Sidebar")}
              aria-controls="nd-sidebar"
              aria-expanded="true"
              class={cn(
                buttonVariants({ variant: "ghost", size: "icon-sm" }),
                "text-fd-muted-foreground",
              )}
              onClick={() => sidebar.setCollapsed(true)}
            >
              <SidebarIcon />
            </Button>
          )}
        </div>
      </div>
      {layout.props.tabs.length > 0 && (
        <LayoutTabsDropdown
          tabs={layout.props.tabs}
          class="min-w-0 bg-fd-secondary text-fd-secondary-foreground rounded-xl px-2.5 py-2 [&_svg]:size-4 border rounded-xl shadow-sm mx-2 mt-2.5 empty:hidden"
        />
      )}
      <ScrollArea type="hover" class="min-h-0 flex-1">
        <ScrollAreaViewport class="size-full rounded-[inherit] p-2 [mask-image:linear-gradient(to_bottom,transparent,white_16px,white_calc(100%-16px),transparent)]">
          <ScrollAreaContent class="flex flex-col">
            <SidebarItems />
          </ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar
          orientation="vertical"
          class="flex h-full w-1.5 select-none transition-opacity opacity-0 data-visible:opacity-100"
        >
          <ScrollAreaThumb class="relative flex-1 rounded-full bg-fd-border" />
        </ScrollAreaScrollbar>
      </ScrollArea>
      {props.children}
    </aside>
  );
}

function IconLinks() {
  const layout = useGlassLayout();
  return (
    <For each={layout.menuItems}>
      {(item) =>
        item.type === "icon" && (
          <Link
            href={item.url}
            external={item.external}
            aria-label={item.label}
            class={cn(
              buttonVariants({ variant: "ghost", size: "icon-sm" }),
              "text-fd-muted-foreground",
            )}
            onClick={() => layout.slots.sidebar.drawerController.close()}
          >
            {item.icon}
          </Link>
        )
      }
    </For>
  );
}

function SidebarItems() {
  const layout = useGlassLayout();
  const tree = useTreeContext();
  return (
    <>
      <For each={layout.menuItems}>
        {(item) => item.type !== "icon" && <SidebarLinkItem item={item} />}
      </For>
      <For each={tree.root.children}>{renderNode}</For>
    </>
  );
}

function SidebarLinkItem(props: { item: Exclude<LinkItemType, IconItemType> }) {
  const pathname = usePathname();
  return (
    <Show when={props.item} keyed>
      {(item) => {
        if (item.type === "custom") return <div>{item.children}</div>;
        if (item.type === "menu") {
          return (
            <SidebarGroup
              url={item.url}
              external={item.external}
              active={isLinkItemActive(item, pathname())}
              title={item.text}
              icon={item.icon}
              shouldOpen
            >
              <For each={item.items}>
                {(child) => <SidebarLinkItem item={child} />}
              </For>
            </SidebarGroup>
          );
        }
        return (
          <SidebarItem
            url={item.url}
            external={item.external}
            active={isLinkItemActive(item, pathname())}
          >
            {item.icon}
            {item.text}
          </SidebarItem>
        );
      }}
    </Show>
  );
}

function renderNode(node: PageTree.Node): JSX.Element {
  if (node.type === "page") {
    return (
      <SidebarItem
        url={node.url}
        external={node.external}
        active={isNodeInPath(node, useTreePath())}
      >
        {node.icon as JSX.Element}
        {node.name as JSX.Element}
      </SidebarItem>
    );
  }
  if (node.type === "folder") {
    return (
      <SidebarGroup
        url={node.index?.url}
        external={node.index?.external}
        active={node.index ? isNodeInPath(node.index, useTreePath()) : false}
        title={node.name as JSX.Element}
        icon={node.icon as JSX.Element}
        collapsible={node.collapsible}
        shouldOpen={
          (node.defaultOpen ?? true) || isNodeInPath(node, useTreePath())
        }
      >
        <For each={node.children}>{renderNode}</For>
      </SidebarGroup>
    );
  }
  return (
    <p class="mt-4 w-full px-2.5 py-1.5 font-medium inline-flex items-center gap-2 [&_svg]:size-4 empty:hidden first:mt-0">
      {node.icon as JSX.Element}
      {node.name as JSX.Element}
    </p>
  );
}

function SidebarItem(props: {
  url: string;
  external?: boolean;
  active: boolean;
  children: JSX.Element;
}) {
  const layout = useGlassLayout();
  return (
    <Link
      href={props.url}
      external={props.external}
      aria-current={props.active ? "page" : undefined}
      class={itemTriggerVariants({ active: props.active })}
      onClick={() => layout.slots.sidebar.drawerController.close()}
    >
      {props.children}
    </Link>
  );
}

function SidebarGroup(props: {
  url?: string;
  external?: boolean;
  title: JSX.Element;
  icon?: JSX.Element;
  active: boolean;
  collapsible?: boolean;
  shouldOpen: boolean;
  children: JSX.Element;
}) {
  const layout = useGlassLayout();
  const shouldOpen = createMemo(() => props.shouldOpen);
  const [open, setOpen] = createSignal(
    (previous: boolean | undefined) => shouldOpen() || (previous ?? false),
  );
  const linkId = createUniqueId();

  function GroupLink() {
    return (
      <Link
        id={linkId}
        href={props.url}
        external={props.external}
        aria-current={props.active ? "page" : undefined}
        class={cn(
          "inline-flex items-center gap-2 [&_svg]:size-4",
          props.collapsible === false &&
            "px-2.5 py-1.5 font-medium mt-4 first:mt-0",
          props.active
            ? "text-fd-primary"
            : "hover:underline hover:decoration-fd-muted-foreground hover:underline-offset-4 hover:decoration-dashed hover:text-fd-accent-foreground",
        )}
        onClick={() => layout.slots.sidebar.drawerController.close()}
      >
        {props.icon}
        {props.title}
      </Link>
    );
  }

  function Chevron() {
    return (
      <ChevronDown
        class={cn(
          "ms-auto text-fd-muted-foreground size-3.5! transition-transform",
          !open() && "-rotate-90",
        )}
      />
    );
  }

  return (
    <Show
      when={props.collapsible !== false}
      fallback={
        <>
          {props.url ? (
            <GroupLink />
          ) : (
            <div class="w-full px-3 py-1.5 font-medium inline-flex items-center gap-2 [&_svg]:size-4 mt-4 first:mt-0">
              {props.icon}
              {props.title}
            </div>
          )}
          {props.children}
        </>
      }
    >
      <Collapsible open={open()} onOpenChange={setOpen} class="mt-4 first:mt-0">
        {props.url ? (
          <div class="flex w-full px-2.5 py-1.5 font-medium">
            <GroupLink />
            <CollapsibleTrigger aria-labelledby={linkId} class="flex-1">
              <Chevron />
            </CollapsibleTrigger>
          </div>
        ) : (
          <CollapsibleTrigger class="w-full px-2.5 py-1.5 font-medium inline-flex items-center gap-2 [&_svg]:size-4">
            {props.icon}
            {props.title}
            <Chevron />
          </CollapsibleTrigger>
        )}
        <CollapsibleContent class="flex flex-col">
          {props.children}
        </CollapsibleContent>
      </Collapsible>
    </Show>
  );
}

function isNodeInPath(node: PageTree.Node, path: PageTree.Node[]) {
  return path.some(
    (other) =>
      other === node || (node.$id !== undefined && other.$id === node.$id),
  );
}
