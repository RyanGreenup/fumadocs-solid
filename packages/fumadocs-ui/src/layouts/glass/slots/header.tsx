import type { ComponentProps, JSX } from "@solidjs/web";

import {
  ChevronsUpDown,
  LanguagesIcon,
  MessageCircleIcon,
  SidebarIcon,
} from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import { DrawerTrigger } from "@ui-sdk/solid/drawer";
import { createMemo, omit, Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { useGlassLayout } from "../context";
import { LayoutTabsDropdown } from "../layout-tabs";

type HeaderProps = ComponentProps<"div">;

const baseVariants =
  "rounded-full bg-fd-popover/80 text-fd-popover-foreground border backdrop-blur-sm shadow-sm";

/** The AI chat, language and theme buttons on wider screens. */
function HeaderTools(): JSX.Element {
  const layout = useGlassLayout();
  const { slots } = layout;
  return (
    <>
      <Show when={layout.props.aiChat?.open === false}>
        <Button
          class={cn(
            buttonVariants({ variant: "secondary" }),
            baseVariants,
            "px-3 gap-2 text-fd-muted-foreground shrink-0 max-md:hidden",
          )}
          onClick={() => layout.props.aiChat?.onOpenChange(true)}
        >
          <MessageCircleIcon class="size-4" />
          {t("Ask AI", { note: "AI chat button" })}
        </Button>
      </Show>
      <Show when={slots.languageSelect} keyed>
        {(languageSelect) => (
          <languageSelect.root
            class={cn(baseVariants, "px-3 rounded-full max-md:hidden")}
          >
            <LanguagesIcon class="size-4 text-fd-muted-foreground shrink-0" />
            <languageSelect.text />
            <ChevronsUpDown class="size-3.5 text-fd-muted-foreground shrink-0" />
          </languageSelect.root>
        )}
      </Show>
      <Show when={slots.themeSwitch} keyed>
        {(ThemeSwitch) => (
          <ThemeSwitch
            class={cn(baseVariants, "shrink-0 px-1.5 max-md:hidden")}
          />
        )}
      </Show>
    </>
  );
}

/** The button that opens the sidebar on narrow screens. */
function DrawerButton(): JSX.Element {
  const { slots } = useGlassLayout();
  return (
    <DrawerTrigger
      controller={slots.sidebar.drawerController}
      class={cn(
        buttonVariants({ variant: "secondary", size: "icon" }),
        baseVariants,
        "shrink-0 size-12 md:hidden",
      )}
      render={(attrs, state) => (
        <button
          {...attrs}
          aria-label={
            state.open
              ? t("Close Sidebar", { note: "aria-label" })
              : t("Open Sidebar", { note: "aria-label" })
          }
        />
      )}
    >
      <SidebarIcon />
    </DrawerTrigger>
  );
}

/** The floating header of the layout, at the bottom on narrow screens. */
function Header(props: HeaderProps): JSX.Element {
  const layout = useGlassLayout();
  const { slots } = layout;
  const sidebar = createMemo(() => slots.sidebar.use());

  const rest = omit(props, "class");
  return (
    <div
      class={cn(
        "sticky flex flex-row justify-end gap-2 [grid-area:left-margin/left-margin/right/right] z-20 px-4 md:top-0 md:pt-2 md:px-2 md:h-(--fd-header-height) md:layout:[--fd-header-height:--spacing(12)] md:bg-linear-to-b md:from-fd-background max-md:bottom-0 max-md:mt-auto max-md:h-16 max-md:pb-4 max-md:bg-linear-to-t max-md:from-fd-background",
        props.class,
      )}
      {...rest}
    >
      <Show when={sidebar().collapsible && sidebar().collapsed}>
        <Button
          aria-label={t("Show Sidebar", { note: "sidebar" })}
          aria-controls="nd-sidebar"
          aria-expanded="false"
          class={cn(
            buttonVariants({ size: "icon-sm", variant: "secondary" }),
            baseVariants,
            "size-10 me-auto shrink-0 max-md:hidden",
          )}
          onClick={() => {
            sidebar().setCollapsed(false);
          }}
        >
          <SidebarIcon />
        </Button>
      </Show>
      <Show when={slots.searchTrigger} keyed>
        {(searchTrigger) => (
          <searchTrigger.sm
            variant="secondary"
            size="icon"
            class={cn(baseVariants, "size-12 shrink-0 md:hidden")}
          />
        )}
      </Show>
      <Show when={layout.props.tabs.length > 0}>
        <LayoutTabsDropdown
          tabs={layout.props.tabs}
          size="lg"
          class={cn(
            baseVariants,
            "min-w-0 ps-4 pe-3 flex-1 [&_svg]:size-5 md:hidden",
          )}
        />
      </Show>
      <Show when={slots.searchTrigger} keyed>
        {(searchTrigger) => (
          <div class="@container flex justify-end flex-1 max-md:hidden">
            <searchTrigger.full
              class={cn(
                baseVariants,
                "text-fd-muted-foreground ps-3 w-full @sm:max-w-[200px]",
              )}
            />
          </div>
        )}
      </Show>
      <HeaderTools />
      <DrawerButton />
    </div>
  );
}

export type { HeaderProps };
export { Header };
