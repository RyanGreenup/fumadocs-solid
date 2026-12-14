import type { ComponentProps, JSX } from "@solidjs/web";

import { ChevronDown, Languages, PanelLeft } from "@lucide/solid";
import { createMemo, dynamicComponent, For, omit, Show } from "solid-js";

import * as Base from "@/components/sidebar/base";
import { createLinkItemRenderer } from "@/components/sidebar/link-item";
import {
  createPageTreeRenderer,
  type SidebarPageTreeComponents,
} from "@/components/sidebar/page-tree";
import { SidebarTabsDropdown } from "@/components/sidebar/tabs/dropdown";
import { buttonVariants } from "@/components/ui/button";
import { LinkItem } from "@/layouts/shared";
import { SearchTrigger } from "@/layouts/shared/slots/search-trigger";
import { cn } from "@/utils/cn";
import { cva } from "@/utils/cva";
import { mergeRefs } from "@/utils/merge-refs";

import { useDocsLayout } from "../client";

const itemVariants = cva(
  "relative flex flex-row items-center gap-2 rounded-lg p-2 text-start text-fd-muted-foreground wrap-anywhere [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        link: "transition-colors hover:bg-fd-accent/50 hover:text-fd-accent-foreground/80 hover:transition-none data-[active=true]:bg-fd-primary/10 data-[active=true]:text-fd-primary data-[active=true]:hover:transition-colors",
        button:
          "transition-colors hover:bg-fd-accent/50 hover:text-fd-accent-foreground/80 hover:transition-none",
      },
      highlight: {
        true: "data-[active=true]:before:content-[''] data-[active=true]:before:bg-fd-primary data-[active=true]:before:absolute data-[active=true]:before:w-px data-[active=true]:before:inset-y-2.5 data-[active=true]:before:inset-s-2.5",
      },
    },
  },
);

export interface SidebarProps extends ComponentProps<"aside"> {
  components?: Partial<SidebarPageTreeComponents>;
  banner?: JSX.Element;
  footer?: JSX.Element;

  /**
   * Support collapsing the sidebar on desktop mode
   *
   * @defaultValue true
   */
  collapsible?: boolean;
}

export type SidebarProviderProps = Base.SidebarProviderProps;

export const { useSidebar, SidebarProvider, SidebarTrigger } = Base;

export function Sidebar(props: SidebarProps) {
  const layout = useDocsLayout();
  const { slots } = layout;
  const icons = createMemo(() =>
    layout.menuItems.filter((item) => item.type === "icon"),
  );
  const links = createMemo(() =>
    layout.menuItems.filter((item) => item.type !== "icon"),
  );
  const NavTitle = dynamicComponent(() => slots.navTitle);
  const Search = dynamicComponent(
    () => slots.searchTrigger && slots.searchTrigger.full,
  );
  const Language = dynamicComponent(
    () => slots.languageSelect && slots.languageSelect.root,
  );
  const LanguageText = dynamicComponent(
    () => slots.languageSelect && slots.languageSelect.text,
  );
  const Theme = dynamicComponent(() => slots.themeSwitch);

  function Viewport() {
    return (
      <Base.SidebarViewport>
        <For each={links()}>
          {(item, i) => (
            <SidebarLinkItem
              item={item}
              class={cn(i() === links().length - 1 && "mb-4")}
            />
          )}
        </For>
        <SidebarPageTree {...props.components} />
      </Base.SidebarViewport>
    );
  }

  function IconLinks(options: { class?: string }) {
    return (
      <For each={icons()}>
        {(item) => (
          <LinkItem
            item={item}
            class={buttonVariants({
              size: "icon-sm",
              variant: "ghost",
              class: options.class,
            })}
            aria-label={item.label}
          >
            {item.icon}
          </LinkItem>
        )}
      </For>
    );
  }

  return (
    <>
      <SidebarContent
        {...omit(props, "footer", "banner", "collapsible", "components")}
      >
        <div class="flex flex-col gap-3 p-4 pb-2">
          <div class="flex">
            <NavTitle class="inline-flex text-[0.9375rem] items-center gap-2.5 font-medium me-auto" />
            {layout.props.nav?.children}
            <Show when={props.collapsible !== false}>
              <Base.SidebarCollapseTrigger
                class={buttonVariants({
                  variant: "ghost",
                  size: "icon-sm",
                  class: "mb-auto text-fd-muted-foreground",
                })}
              >
                <PanelLeft />
              </Base.SidebarCollapseTrigger>
            </Show>
          </div>
          <Search hideIfDisabled />
          <Show when={layout.props.tabs.length > 0}>
            <SidebarTabsDropdown
              options={
                layout.props.tabMode === "auto"
                  ? layout.props.tabs
                  : layout.props.tabs.filter(
                      (tab) => typeof tab.$folder?.root === "string",
                    )
              }
            />
          </Show>
          {props.banner}
        </div>
        <Viewport />
        <Show
          when={
            slots.languageSelect ||
            icons().length > 0 ||
            slots.themeSwitch ||
            props.footer
          }
        >
          <div class="flex flex-col p-4 pt-2">
            <Language
              variant="secondary"
              class="text-fd-muted-foreground text-start justify-start bg-fd-secondary/50 mb-2"
            >
              <Languages class="size-4.5" />
              <LanguageText />
              <ChevronDown class="ms-auto size-3.5" />
            </Language>
            <div class="flex text-fd-muted-foreground items-center border bg-fd-secondary/50 p-0.5 pe-0 rounded-lg empty:hidden">
              <IconLinks />
              <Theme class="px-1 py-0 border-y-0 border-e-0 rounded-none ms-auto *:rounded-md" />
            </div>
            {props.footer}
          </div>
        </Show>
      </SidebarContent>
      <Base.SidebarDrawer>
        <Base.SidebarDrawerOverlay class="backdrop-blur-xs" />
        <Base.SidebarDrawerContent class="text-[0.9375rem] flex flex-col gap-0 p-0 shadow-lg border-s w-[85%] max-w-[380px] bg-fd-background">
          <div class="flex flex-col gap-3 p-4 pb-2">
            <div class="flex text-fd-muted-foreground items-center gap-1.5">
              <div class="flex flex-1">
                <IconLinks class="p-2" />
              </div>
              <Language>
                <Languages class="size-4.5" />
                <LanguageText />
              </Language>
              <Theme class="p-0" />
              <SidebarTrigger
                class={buttonVariants({
                  variant: "ghost",
                  size: "icon-sm",
                  class: "p-2",
                })}
              >
                <PanelLeft />
              </SidebarTrigger>
            </div>
            <Show when={layout.props.tabs.length > 0}>
              <SidebarTabsDropdown options={layout.props.tabs} />
            </Show>
            {props.banner}
          </div>
          <Viewport />
          <div class="flex flex-col border-t p-4 pt-2 empty:hidden">
            {props.footer}
          </div>
        </Base.SidebarDrawerContent>
      </Base.SidebarDrawer>
    </>
  );
}

function SidebarContent(props: ComponentProps<"aside">) {
  return (
    <Base.SidebarContent>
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
              {...omit(props, "ref", "children", "class")}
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
            <Base.SidebarCollapseTrigger
              class={buttonVariants({
                variant: "ghost",
                size: "icon-sm",
                class: "rounded-lg",
              })}
            >
              <PanelLeft />
            </Base.SidebarCollapseTrigger>
            <SearchTrigger class="rounded-lg" hideIfDisabled />
          </div>
        </>
      )}
    </Base.SidebarContent>
  );
}

function itemStyle(depth: number, style: ComponentProps<"div">["style"]) {
  const offset = `calc(${2 + 3 * depth} * var(--spacing))`;
  return typeof style === "string"
    ? `padding-inline-start:${offset};${style}`
    : { "padding-inline-start": offset, ...style };
}

function SidebarSeparator(props: ComponentProps<"p">) {
  const depth = Base.useFolderDepth();

  return (
    <Base.SidebarSeparator
      {...props}
      class={cn(
        "inline-flex items-center gap-2 mb-1 px-2 mt-6 empty:mb-0 [&_svg]:size-4 [&_svg]:shrink-0",
        depth === 0 && "first:mt-0",
        props.class,
      )}
      style={itemStyle(depth, props.style)}
    />
  );
}

function SidebarItem(props: ComponentProps<typeof Base.SidebarItem>) {
  const depth = Base.useFolderDepth();

  return (
    <Base.SidebarItem
      {...props}
      class={cn(
        itemVariants({ variant: "link", highlight: depth >= 1 }),
        props.class,
      )}
      style={itemStyle(depth, props.style)}
    />
  );
}

function SidebarFolderTrigger(
  props: ComponentProps<typeof Base.SidebarFolderTrigger>,
) {
  const folder = Base.useFolder()!;

  return (
    <Base.SidebarFolderTrigger
      {...props}
      class={(state) =>
        cn(
          itemVariants({ variant: folder.collapsible ? "button" : null }),
          "w-full",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
      style={(state) =>
        itemStyle(
          folder.depth - 1,
          typeof props.style === "function" ? props.style(state) : props.style,
        )
      }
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
        itemVariants({ variant: "link", highlight: depth > 1 }),
        "w-full",
        props.class,
      )}
      style={itemStyle(depth - 1, props.style)}
    />
  );
}

function SidebarFolderContent(
  props: ComponentProps<typeof Base.SidebarFolderContent>,
) {
  const depth = Base.useFolderDepth();

  return (
    <Base.SidebarFolderContent
      {...props}
      class={(state) =>
        cn(
          "relative flex flex-col gap-0.5 pt-0.5",
          depth === 1 &&
            "before:content-[''] before:absolute before:w-px before:inset-y-1 before:bg-fd-border before:inset-s-2.5",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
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
