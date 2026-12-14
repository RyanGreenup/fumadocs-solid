import { Languages, SidebarIcon, X } from "@lucide/solid";
import { dynamic, type ComponentProps, type JSX } from "@solidjs/web";
import { type Component, createMemo, For, omit } from "solid-js";

import * as Base from "@/components/sidebar/base";
import { createLinkItemRenderer } from "@/components/sidebar/link-item";
import {
  createPageTreeRenderer,
  type SidebarPageTreeComponents,
} from "@/components/sidebar/page-tree";
import { SidebarTabsDropdown } from "@/components/sidebar/tabs/dropdown";
import { buttonVariants } from "@/components/ui/button";
import { LinkItem } from "@/layouts/shared";
import { cn } from "@/utils/cn";
import { mergeRefs } from "@/utils/merge-refs";

import { useNotebookLayout } from "../client";
import { FolderContent, sidebarItems } from "./sidebar-items";

export { SidebarTabsDropdown };

export interface SidebarProps extends ComponentProps<"aside"> {
  components?: Partial<SidebarPageTreeComponents>;
  banner?: JSX.Element | Component<ComponentProps<"div">>;
  footer?: JSX.Element | Component<ComponentProps<"div">>;
  /**
   * Support collapsing the sidebar on desktop mode
   *
   * @defaultValue true
   */
  collapsible?: boolean;
}

export type SidebarProviderProps = Base.SidebarProviderProps;

export const { useSidebar } = Base;

export function SidebarProvider(props: SidebarProviderProps) {
  return <Base.SidebarProvider {...props} />;
}

export function SidebarTrigger(props: ComponentProps<"button">) {
  return <Base.SidebarTrigger {...props} />;
}

export function SidebarCollapseTrigger(props: ComponentProps<"button">) {
  return <Base.SidebarCollapseTrigger {...props} />;
}

function SidebarContent(props: ComponentProps<"aside">) {
  const layout = useNotebookLayout();
  const auto = () => layout.props.nav?.mode !== "top";
  return (
    <Base.SidebarContent>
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
          {state.collapsed && (
            <div
              class="absolute start-0 inset-y-0 w-4"
              onPointerEnter={state.onPointerEnter}
              onPointerLeave={state.onPointerLeave}
            />
          )}
          <aside
            id="nd-sidebar"
            {...omit(props, "ref")}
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
    </Base.SidebarContent>
  );
}

function SidebarFolderContent(
  props: ComponentProps<typeof Base.SidebarFolderContent>,
) {
  return (
    <FolderContent
      {...props}
      class={(state) =>
        cn(
          "flex flex-col gap-0.5 pt-0.5",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}

const components = { ...sidebarItems, SidebarFolderContent };
const SidebarPageTree = createPageTreeRenderer(components);
const SidebarLinkItem = createLinkItemRenderer(components);

export function Sidebar(props: SidebarProps) {
  const layout = useNotebookLayout();
  const { slots } = layout;
  const rest = omit(props, "banner", "footer", "components", "collapsible");
  const links = createMemo(() =>
    layout.menuItems.filter((item) => item.type !== "icon"),
  );
  const icons = createMemo(() =>
    layout.menuItems.filter((item) => item.type === "icon"),
  );
  const NavTitle = dynamic(() => slots.navTitle);

  function DefaultBanner(attrs: ComponentProps<"div">) {
    return (
      <div
        {...attrs}
        class={cn("flex flex-col gap-3 p-4 pb-2 empty:hidden", attrs.class)}
      >
        {attrs.children}
        {typeof props.banner !== "function" && props.banner}
      </div>
    );
  }
  function DefaultFooter(attrs: ComponentProps<"div">) {
    return (
      <div {...attrs}>
        {attrs.children}
        {typeof props.footer !== "function" && props.footer}
      </div>
    );
  }
  const Banner = dynamic(() =>
    typeof props.banner === "function" ? props.banner : DefaultBanner,
  );
  const Footer = dynamic(() =>
    typeof props.footer === "function" ? props.footer : DefaultFooter,
  );

  function Viewport() {
    return (
      <Base.SidebarViewport>
        <For each={links()}>
          {(item, i) => (
            <SidebarLinkItem
              item={item}
              class={cn("lg:hidden", i() === links().length - 1 && "mb-4")}
            />
          )}
        </For>
        <SidebarPageTree {...props.components} />
      </Base.SidebarViewport>
    );
  }

  function IconLinks(attrs: { mobile?: boolean }) {
    return (
      <For each={icons()}>
        {(item, i) => (
          <LinkItem
            item={item}
            class={cn(
              buttonVariants({ size: "icon-sm", variant: "ghost" }),
              "lg:hidden",
              attrs.mobile && "text-fd-muted-foreground",
              attrs.mobile && i() === icons().length - 1 && "me-auto",
            )}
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
      <SidebarContent {...rest}>
        <Banner>
          {layout.props.nav?.mode !== "top" && (
            <div class="flex justify-between">
              <NavTitle class="inline-flex items-center gap-2.5 font-medium" />
              {layout.props.nav?.children}
              {props.collapsible !== false && (
                <SidebarCollapseTrigger
                  class={buttonVariants({
                    variant: "ghost",
                    size: "icon-sm",
                    class: "mt-px mb-auto text-fd-muted-foreground",
                  })}
                >
                  <SidebarIcon />
                </SidebarCollapseTrigger>
              )}
            </div>
          )}
          {layout.props.tabs.length > 0 && (
            <SidebarTabsDropdown
              options={layout.props.tabs}
              class={cn(layout.props.tabMode === "navbar" && "lg:hidden")}
            />
          )}
        </Banner>
        <Viewport />
        <Footer
          class={cn(
            "hidden flex-row text-fd-muted-foreground items-center border-t px-4 py-2.5",
            icons().length > 0 && "max-lg:flex",
          )}
        >
          <IconLinks />
        </Footer>
      </SidebarContent>
      <Base.SidebarDrawer>
        <Base.SidebarDrawerOverlay class="backdrop-blur-xs" />
        <Base.SidebarDrawerContent
          {...omit(rest, "ref")}
          style={rest.style || undefined}
          class={cn(
            "text-[0.9375rem] flex flex-col gap-0 p-0 shadow-lg border-s w-[85%] max-w-[380px] bg-fd-background",
            rest.class,
          )}
        >
          <Banner>
            <SidebarTrigger
              class={buttonVariants({
                size: "icon-sm",
                variant: "ghost",
                class: "ms-auto text-fd-muted-foreground",
              })}
            >
              <X />
            </SidebarTrigger>
            {layout.props.tabs.length > 0 && (
              <SidebarTabsDropdown options={layout.props.tabs} />
            )}
          </Banner>
          <Viewport />
          <Footer
            class={cn(
              "hidden flex-row text-fd-muted-foreground items-center border-t p-4 pt-2 justify-end",
              (slots.languageSelect || slots.themeSwitch) && "flex",
              icons().length > 0 && "max-lg:flex",
            )}
          >
            <IconLinks mobile />
            {slots.languageSelect && (
              <slots.languageSelect.root>
                <Languages class="size-4.5 text-fd-muted-foreground" />
              </slots.languageSelect.root>
            )}
            {slots.themeSwitch && <slots.themeSwitch />}
          </Footer>
        </Base.SidebarDrawerContent>
      </Base.SidebarDrawer>
    </>
  );
}
