import type { ComponentProps, JSX } from "@solidjs/web";

import {
  ScrollArea,
  ScrollAreaViewport,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
} from "@ui-sdk/solid/scroll-area";
import { omit, useContext, onFlush } from "solid-js";

import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { useFolderDepth, SidebarTreeContext, useSidebar } from "./base/context";

/** The scrolling area of the sidebar. */
function SidebarViewport(
  props: ComponentProps<typeof ScrollArea>,
): JSX.Element {
  const rest = omit(props, "class", "children");
  return (
    <ScrollArea
      type="hover"
      {...rest}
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

/** The name of a section in the sidebar. */
function SidebarSeparator(props: ComponentProps<"p">): JSX.Element {
  const depth = useFolderDepth();
  const tree = useContext(SidebarTreeContext);
  return (
    <p
      // Only items and groups belong in a tree, so the section name is visual only.
      aria-hidden={tree === false ? undefined : "true"}
      {...props}
      class={cn(
        "inline-flex items-center gap-2 mb-1.5 px-2 mt-6 empty:mb-0",
        depth === 0 && "first:mt-0",
        props.class,
      )}
    />
  );
}

/** The button that opens the sidebar drawer. */
function SidebarTrigger(props: ComponentProps<"button">): JSX.Element {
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

/** The button that collapses or expands the desktop sidebar. */
function SidebarCollapseTrigger(props: ComponentProps<"button">): JSX.Element {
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
          if (button.matches("[inert] *")) {
            document
              .querySelector<HTMLElement>(
                '[aria-controls="nd-sidebar"]:not([inert] *)',
              )
              ?.focus();
          }
        });
      }}
      {...props}
    />
  );
}

export {
  SidebarViewport,
  SidebarSeparator,
  SidebarTrigger,
  SidebarCollapseTrigger,
};
export type { SidebarTreeHandle } from "./base/context";
export {
  SidebarTreeContext,
  useSidebar,
  useFolder,
  useFolderDepth,
} from "./base/context";
export type { SidebarProviderProps } from "./base/provider";
export { SidebarProvider } from "./base/provider";
export { useAutoScroll } from "./base/tree";
export { SidebarItem } from "./base/item";
export { SidebarFolder } from "./base/folder";
export { SidebarFolderTrigger } from "./base/folder-trigger";
export { SidebarFolderLink } from "./base/folder-link";
export { SidebarFolderContent } from "./base/folder-content";
export {
  SidebarDrawer,
  SidebarDrawerOverlay,
  SidebarDrawerContent,
} from "./base/drawer";
export { SidebarContent } from "./base/content";
