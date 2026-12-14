import type { ComponentProps, JSX } from "@solidjs/web";

import { ChevronDown, ExternalLink } from "@lucide/solid";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/solid/collapsible";
import {
  Drawer,
  DrawerBackdrop,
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
import scrollIntoView from "scroll-into-view-if-needed";
import {
  type Accessor,
  createContext,
  createEffect,
  createMemo,
  createSignal,
  omit,
  onFlush,
  type Setter,
  Show,
  useContext,
} from "solid-js";

import { Link, type LinkProps, useMediaQuery, usePathname } from "@/framework";
import { cn } from "@/utils/cn";
import { useHotKey } from "@/utils/hotkey";
import { t } from "@/utils/t";

interface SidebarContext {
  open: boolean;
  setOpen: Setter<boolean>;
  collapsed: boolean;
  setCollapsed: Setter<boolean>;
  /** Set to false to keep the drawer open on the next navigation. */
  closeOnRedirect: { current: boolean };
  defaultOpenLevel: number;
  prefetch?: boolean;
  mode: "drawer" | "full";
}

export interface SidebarProviderProps {
  /** Open folders through this depth, starting at 1. Defaults to 0. */
  defaultOpenLevel?: number;
  /** Prefetch links. The default depends on the framework. */
  prefetch?: boolean;
  /** Allow collapsing the desktop sidebar. Defaults to true. */
  collapsible?: boolean;
  children?: JSX.Element;
}

const SidebarContext = createContext<SidebarContext | null>(null);
const FolderContext = createContext<{
  open: boolean;
  setOpen: Setter<boolean>;
  depth: number;
  collapsible: boolean;
} | null>(null);

export function SidebarProvider(props: SidebarProviderProps) {
  const closeOnRedirect = { current: true };
  const [open, setOpen] = createSignal(false);
  const [collapsed, setCollapsed] = createSignal(false);
  const pathname = usePathname();
  const mobile = useMediaQuery("(width < 768px)");

  createEffect(
    pathname,
    () => {
      if (closeOnRedirect.current) setOpen(false);
      closeOnRedirect.current = true;
    },
    { defer: true },
  );

  useHotKey(
    (e) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.key !== "b")
        return;
      e.preventDefault();
      setCollapsed((prev) => !prev);
    },
    {
      get enabled() {
        return props.collapsible !== false && !mobile();
      },
      ignoreTyping: true,
    },
  );

  const context: SidebarContext = {
    get open() {
      return open();
    },
    setOpen,
    get collapsed() {
      return collapsed();
    },
    setCollapsed,
    closeOnRedirect,
    get defaultOpenLevel() {
      return props.defaultOpenLevel ?? 0;
    },
    get prefetch() {
      return props.prefetch;
    },
    get mode() {
      return mobile() ? "drawer" : "full";
    },
  };
  return <SidebarContext value={context}>{props.children}</SidebarContext>;
}

export function useSidebar(): SidebarContext {
  const ctx = useContext(SidebarContext);
  if (!ctx)
    throw new Error(
      "Missing SidebarContext, make sure you have wrapped the component in <DocsLayout /> and the context is available.",
    );
  return ctx;
}

export function useFolder() {
  return useContext(FolderContext);
}

export function useFolderDepth() {
  return useFolder()?.depth ?? 0;
}

interface SidebarContentState {
  ref: (element: HTMLElement) => void;
  collapsed: boolean;
  hovered: boolean;
  onPointerEnter: (event: PointerEvent) => void;
  onPointerLeave: (event: PointerEvent) => void;
}

export function SidebarContent(props: {
  children: (state: SidebarContentState) => JSX.Element;
}) {
  const sidebar = useSidebar();
  const [hover, setHover] = createSignal(false);
  let element: HTMLElement;
  let timer: number | undefined;

  createEffect(
    () => sidebar.collapsed && sidebar.mode === "full",
    () => {
      setHover(false);
      return () => window.clearTimeout(timer);
    },
  );

  function shouldIgnoreHover(e: PointerEvent): boolean {
    return (
      !sidebar.collapsed ||
      e.pointerType === "touch" ||
      element.getAnimations().length > 0
    );
  }

  const state: SidebarContentState = {
    ref(el) {
      element = el;
    },
    get collapsed() {
      return sidebar.collapsed;
    },
    get hovered() {
      return hover();
    },
    onPointerEnter(e) {
      if (shouldIgnoreHover(e)) return;
      window.clearTimeout(timer);
      setHover(true);
    },
    onPointerLeave(e) {
      if (shouldIgnoreHover(e)) return;
      window.clearTimeout(timer);
      // Delay closing near the edge of the viewport.
      timer = window.setTimeout(
        () => setHover(false),
        Math.min(e.clientX, document.body.clientWidth - e.clientX) > 100
          ? 0
          : 500,
      );
    },
  };
  return <Show when={sidebar.mode === "full"}>{props.children(state)}</Show>;
}

export function SidebarDrawer(props: { children?: JSX.Element }) {
  const sidebar = useSidebar();
  return (
    <Drawer
      side="end"
      open={sidebar.open && sidebar.mode === "drawer"}
      onOpenChange={sidebar.setOpen}
    >
      {props.children}
    </Drawer>
  );
}

export function SidebarDrawerOverlay(
  props: ComponentProps<typeof DrawerBackdrop>,
) {
  return <DrawerBackdrop {...props} />;
}

export function SidebarDrawerContent(
  props: Omit<ComponentProps<typeof DrawerContent>, "children"> & {
    children?: JSX.Element;
  },
) {
  return (
    <DrawerContent
      id="nd-sidebar-mobile"
      initialFocus='#nd-sidebar-mobile [aria-controls="nd-sidebar-mobile"]'
      {...omit(props, "children")}
    >
      <DrawerTitle class="sr-only">
        {t("Sidebar", { note: "aria-label" })}
      </DrawerTitle>
      {props.children}
    </DrawerContent>
  );
}

export function SidebarViewport(props: ComponentProps<typeof ScrollArea>) {
  return (
    <ScrollArea
      type="hover"
      {...omit(props, "class", "children")}
      class={(state) =>
        cn(
          "min-h-0 flex-1",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    >
      {(state) => (
        <>
          <ScrollAreaViewport class="size-full rounded-[inherit] p-4 overscroll-contain mask-[linear-gradient(to_bottom,transparent,white_12px,white_calc(100%-12px),transparent)]">
            <ScrollAreaContent class="flex flex-col gap-0.5">
              {(() => {
                const content = props.children;
                return typeof content === "function" ? content(state) : content;
              })()}
            </ScrollAreaContent>
          </ScrollAreaViewport>
          <ScrollAreaScrollbar
            orientation="vertical"
            class="flex h-full w-1.5 select-none transition-opacity opacity-0 data-visible:opacity-100"
          >
            <ScrollAreaThumb class="relative flex-1 rounded-full bg-fd-border" />
          </ScrollAreaScrollbar>
        </>
      )}
    </ScrollArea>
  );
}

export function SidebarSeparator(props: ComponentProps<"p">) {
  const depth = useFolderDepth();
  return (
    <p
      {...props}
      class={cn(
        "inline-flex items-center gap-2 mb-1.5 px-2 mt-6 empty:mb-0",
        depth === 0 && "first:mt-0",
        props.class,
      )}
    />
  );
}

export function SidebarItem(
  props: LinkProps & {
    active?: boolean;
    icon?: JSX.Element;
  },
) {
  let element: HTMLAnchorElement;
  const sidebar = useSidebar();
  useAutoScroll(
    () => !!props.active,
    () => element,
  );

  return (
    <Link
      data-active={String(!!props.active)}
      aria-current={props.active ? "page" : undefined}
      prefetch={sidebar.prefetch}
      {...omit(props, "active", "icon", "children", "ref")}
      ref={[
        (node) => {
          element = node;
        },
        props.ref,
      ]}
    >
      {props.icon ?? (props.external ? <ExternalLink /> : null)}
      {props.children}
    </Link>
  );
}

export function SidebarFolder(
  props: ComponentProps<"div"> & {
    active?: boolean;
    defaultOpen?: boolean;
    collapsible?: boolean;
  },
) {
  const sidebar = useSidebar();
  const depth = useFolderDepth() + 1;
  const defaultOpen = createMemo(
    () =>
      props.collapsible === false ||
      !!props.active ||
      (props.defaultOpen ?? sidebar.defaultOpenLevel >= depth),
  );
  // Opening a new branch should not collapse the previous one.
  const [open, setOpen] = createSignal<boolean>(
    (prev) => defaultOpen() || !!prev,
  );
  const context = {
    get open() {
      return open();
    },
    setOpen,
    depth,
    get collapsible() {
      return props.collapsible !== false;
    },
  };

  return (
    <Collapsible
      open={open()}
      onOpenChange={setOpen}
      disabled={!context.collapsible}
      {...omit(props, "active", "defaultOpen", "collapsible", "children")}
      style={props.style || undefined}
    >
      <FolderContext value={context}>{props.children}</FolderContext>
    </Collapsible>
  );
}

function FolderChevron() {
  const folder = useFolder()!;
  return (
    <ChevronDown
      data-icon
      class={cn(
        "ms-auto transition-transform",
        !folder.open && "-rotate-90 rtl:rotate-90",
      )}
    />
  );
}

export function SidebarFolderTrigger(
  props: Omit<ComponentProps<typeof CollapsibleTrigger>, "children"> & {
    children?: JSX.Element;
  },
) {
  const folder = useFolder()!;
  const rest = omit(props, "children");
  const state = {
    get open() {
      return folder.open;
    },
    get disabled() {
      return !folder.collapsible;
    },
  };
  return (
    <Show
      when={folder.collapsible}
      fallback={
        <div
          {...(omit(rest, "render", "class", "style") as ComponentProps<"div">)}
          class={
            typeof props.class === "function" ? props.class(state) : props.class
          }
          style={
            typeof props.style === "function" ? props.style(state) : props.style
          }
        >
          {props.children}
        </div>
      }
    >
      <CollapsibleTrigger {...rest}>
        {props.children}
        <FolderChevron />
      </CollapsibleTrigger>
    </Show>
  );
}

export function SidebarFolderLink(props: LinkProps & { active?: boolean }) {
  let element: HTMLAnchorElement;
  const folder = useFolder()!;
  const sidebar = useSidebar();
  useAutoScroll(
    () => !!props.active,
    () => element,
  );

  return (
    <Link
      data-active={String(!!props.active)}
      aria-current={props.active ? "page" : undefined}
      onClick={(e) => {
        if (!folder.collapsible) return;
        if (e.target instanceof Element && e.target.closest("[data-icon]")) {
          folder.setOpen((prev) => !prev);
          e.preventDefault();
        } else {
          folder.setOpen(props.active ? !folder.open : true);
        }
      }}
      prefetch={sidebar.prefetch}
      {...omit(props, "active", "children", "ref")}
      ref={[
        (node) => {
          element = node;
        },
        props.ref,
      ]}
    >
      {props.children}
      <Show when={folder.collapsible}>
        <FolderChevron />
      </Show>
    </Link>
  );
}

export function SidebarFolderContent(
  props: Omit<ComponentProps<typeof CollapsiblePanel>, "children"> & {
    children?: JSX.Element;
  },
) {
  return (
    <CollapsiblePanel
      {...props}
      class={(state) =>
        cn(
          "overflow-hidden h-(--collapsible-panel-height) transition-[height,opacity] data-starting-style:opacity-0 data-starting-style:h-0 data-ending-style:h-0 data-ending-style:opacity-0",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}

export function SidebarTrigger(props: ComponentProps<"button">) {
  const sidebar = useSidebar();
  return (
    <button
      type="button"
      aria-label={
        sidebar.open
          ? t("Close Sidebar", { note: "aria-label" })
          : t("Open Sidebar", { note: "aria-label" })
      }
      aria-expanded={sidebar.open ? "true" : "false"}
      aria-controls="nd-sidebar-mobile"
      onClick={() => {
        sidebar.setOpen((prev) => !prev);
      }}
      {...props}
    />
  );
}

export function SidebarCollapseTrigger(props: ComponentProps<"button">) {
  const sidebar = useSidebar();
  return (
    <button
      type="button"
      aria-label={t("Collapse Sidebar", { note: "aria-label" })}
      aria-controls="nd-sidebar"
      aria-expanded={sidebar.collapsed ? "false" : "true"}
      data-collapsed={String(sidebar.collapsed)}
      onClick={(e) => {
        const button = e.currentTarget;
        sidebar.setCollapsed((prev) => !prev);
        onFlush(() => {
          // Hand focus to the visible trigger if this one became hidden.
          if (button.matches("[inert] *"))
            document
              .querySelector<HTMLElement>(
                '[aria-controls="nd-sidebar"]:not([inert] *)',
              )
              ?.focus();
        });
      }}
      {...props}
    />
  );
}

export function useAutoScroll(
  active: Accessor<boolean>,
  ref: Accessor<HTMLElement | null>,
) {
  const sidebar = useSidebar();
  createEffect(
    createMemo(() => active() && sidebar.mode),
    (mode) => {
      if (!mode) return;
      const element = ref();
      if (!element) return;
      scrollIntoView(element, {
        boundary: document.getElementById(
          mode === "drawer" ? "nd-sidebar-mobile" : "nd-sidebar",
        ),
        scrollMode: "if-needed",
      });
    },
  );
}
