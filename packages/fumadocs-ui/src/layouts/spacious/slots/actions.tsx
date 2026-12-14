import type { ComponentProps } from "@solidjs/web";

import {
  ArrowUpRightIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronsUpDownIcon,
  EllipsisIcon,
  LanguagesIcon,
  MessageCircleIcon,
  MonitorIcon,
  MoonIcon,
  SunIcon,
  SunMoonIcon,
} from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@ui-sdk/solid/menu";
import { createMemo, For, omit, Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/contexts/i18n";
import { Link } from "@/framework";
import { LinkItem } from "@/layouts/shared";
import {
  type ColorSchemeValue,
  setColorScheme,
  useTheme,
} from "@/provider/color-scheme";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { useSpaciousLayout } from "..";

const popupClass =
  "flex flex-col z-50 max-h-(--available-height) overflow-y-auto rounded-xl border bg-fd-popover text-sm text-fd-popover-foreground shadow-lg outline-hidden origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] data-starting-style:opacity-0 data-starting-style:scale-95 data-ending-style:opacity-0 data-ending-style:scale-97 data-ending-style:duration-100 motion-reduce:transition-none";

const itemClass =
  "flex w-full min-h-9 items-center gap-3 rounded-lg px-2.5 py-1.5 text-start outline-hidden transition-colors duration-100 data-highlighted:bg-fd-accent data-highlighted:text-fd-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0";

function IconLinks(props: { class?: string }) {
  const layout = useSpaciousLayout();
  return (
    <For each={layout.menuItems}>
      {(item) =>
        item.type === "icon" && (
          <LinkItem
            item={item}
            aria-label={item.label}
            class={cn(
              buttonVariants({ variant: "ghost", size: "icon-sm" }),
              props.class,
            )}
          >
            {item.icon}
          </LinkItem>
        )
      }
    </For>
  );
}

export function HeaderActions(props: ComponentProps<"div">) {
  const layout = useSpaciousLayout();
  const { slots } = layout;
  return (
    <div
      class={cn(
        "flex items-center gap-0.5 rounded-lg bg-fd-background",
        props.class,
      )}
      {...omit(props, "class")}
    >
      {layout.props.aiChat && !layout.props.aiChat.open && (
        <Button
          type="button"
          class={cn(
            buttonVariants({ variant: "ghost" }),
            "h-7.5 gap-1.5 px-2 text-fd-muted-foreground max-lg:hidden",
          )}
          onClick={() => layout.props.aiChat?.onOpenChange(true)}
        >
          <MessageCircleIcon class="size-4" />
          {t("Ask AI")}
        </Button>
      )}
      {slots.languageSelect && (
        <slots.languageSelect.root class="h-7.5 gap-1.5 px-2 text-fd-muted-foreground max-lg:hidden">
          <LanguagesIcon class="size-4" />
          <slots.languageSelect.text />
          <ChevronDownIcon class="size-3.5 transition-transform in-data-open:rotate-180" />
        </slots.languageSelect.root>
      )}
      <IconLinks class="text-fd-muted-foreground max-lg:hidden" />
      <OptionsMenu />
    </div>
  );
}

function OptionsMenu() {
  const layout = useSpaciousLayout();
  const { slots } = layout;
  const iconLinks = createMemo(() =>
    layout.menuItems.filter((item) => item.type === "icon"),
  );
  return (
    <Show
      when={
        layout.props.aiChat ||
        slots.themeSwitch ||
        slots.languageSelect ||
        iconLinks().length
      }
    >
      <Menu>
        <MenuTrigger
          aria-label={t("Options", { note: "aria-label" })}
          class={cn(
            buttonVariants({ variant: "ghost", size: "icon-sm" }),
            "text-fd-muted-foreground data-open:bg-fd-accent data-open:text-fd-accent-foreground",
            // only the theme options remain on wider viewports
            !slots.themeSwitch && "lg:hidden",
          )}
        >
          <EllipsisIcon />
        </MenuTrigger>
        <MenuContent
          align="end"
          sideOffset={8}
          class={cn(popupClass, "w-64 *:not-first:border-t")}
        >
          {(layout.props.aiChat || slots.themeSwitch) && (
            <div class="flex flex-col p-1">
              {layout.props.aiChat && (
                <MenuItem
                  class={cn(itemClass, "lg:hidden")}
                  onSelect={() =>
                    layout.props.aiChat?.onOpenChange(!layout.props.aiChat.open)
                  }
                >
                  <MessageCircleIcon class="text-fd-muted-foreground" />
                  {t("Ask AI", { note: "AI chat button" })}
                </MenuItem>
              )}
              {slots.themeSwitch && (
                <div class="flex items-center gap-3 py-1 ps-2.5 pe-1">
                  <SunMoonIcon class="size-4 text-fd-muted-foreground" />
                  <span aria-hidden="true" class="flex-1">
                    {t("Theme", { note: "site menu" })}
                  </span>
                  <ThemeSegments />
                </div>
              )}
            </div>
          )}
          {slots.languageSelect && <Languages class="lg:hidden" />}
          {iconLinks().length > 0 && (
            <div class="flex flex-col p-1 lg:hidden">
              <For each={iconLinks()}>
                {(item) => (
                  <MenuItem
                    render={(attrs) => (
                      <Link
                        {...attrs}
                        href={item.url}
                        external={item.external}
                      />
                    )}
                    class={itemClass}
                  >
                    <span class="flex items-center justify-center size-4">
                      {item.icon}
                    </span>
                    <span class="flex-1">{item.text}</span>
                    {item.external && (
                      <ArrowUpRightIcon class="text-fd-muted-foreground" />
                    )}
                  </MenuItem>
                )}
              </For>
            </div>
          )}
        </MenuContent>
      </Menu>
    </Show>
  );
}

function Languages(props: { class?: string }) {
  const i18n = useI18n();
  return (
    <div class={cn("p-1", props.class)}>
      <MenuSub>
        <MenuSubTrigger class={cn(itemClass, "data-open:bg-fd-accent")}>
          <LanguagesIcon class="text-fd-muted-foreground" />
          <span class="flex-1 whitespace-nowrap">{t("Language")}</span>
          <span class="truncate text-fd-muted-foreground">
            {i18n.locales?.find((item) => item.locale === i18n.locale)?.name}
          </span>
          <ChevronsUpDownIcon class="size-3.5! text-fd-muted-foreground" />
        </MenuSubTrigger>
        <MenuSubContent
          sideOffset={8}
          alignOffset={-4}
          class={cn(popupClass, "min-w-44 p-1")}
        >
          <MenuRadioGroup
            value={i18n.locale}
            onValueChange={(value) => i18n.onChange?.(value)}
          >
            <For each={i18n.locales}>
              {(item) => (
                <MenuRadioItem
                  value={item.locale}
                  closeOnSelect
                  class={itemClass}
                >
                  <span class="flex-1">{item.name}</span>
                  <MenuItemIndicator>
                    <CheckIcon class="text-fd-primary" />
                  </MenuItemIndicator>
                </MenuRadioItem>
              )}
            </For>
          </MenuRadioGroup>
        </MenuSubContent>
      </MenuSub>
    </div>
  );
}

const themes = [
  // the angle each icon turns in from when picked
  ["system", MonitorIcon, "0deg"],
  ["light", SunIcon, "-90deg"],
  ["dark", MoonIcon, "40deg"],
] as const;

function ThemeSegments() {
  const theme = useTheme();
  const labels = {
    light: t("Light", { note: "aria-label" }),
    dark: t("Dark", { note: "aria-label" }),
    system: t("System", { note: "aria-label" }),
  };
  const index = createMemo(() =>
    themes.findIndex(([key]) => key === theme.theme),
  );

  function onPick(e: { currentTarget: HTMLElement }, turn: string) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.currentTarget.firstElementChild?.animate(
      [
        { rotate: turn, scale: 0.6 },
        { rotate: "0deg", scale: 1 },
      ],
      { duration: 520, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
    );
  }

  return (
    <MenuRadioGroup
      value={theme.theme}
      onValueChange={(value: string) =>
        setColorScheme(value as ColorSchemeValue)
      }
      aria-label={t("Toggle Theme", { note: "aria-label" })}
      class="relative flex rounded-full border bg-fd-secondary p-0.5"
    >
      {index() !== -1 && (
        <span
          aria-hidden="true"
          class="absolute top-0.5 start-0.5 size-7 rounded-full bg-fd-background shadow-sm ring-1 ring-fd-border translate-x-[calc(var(--index)*100%)] rtl:-translate-x-[calc(var(--index)*100%)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ "--index": index() }}
        />
      )}
      {themes.map(([key, Icon, turn]) => (
        <MenuRadioItem
          value={key}
          aria-label={labels[key]}
          class={cn(
            "relative flex items-center justify-center size-7 rounded-full outline-hidden transition-colors duration-150 hover:text-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring data-highlighted:text-fd-foreground [&_svg]:size-3.5",
            key === theme.theme
              ? "text-fd-foreground"
              : "text-fd-muted-foreground data-highlighted:bg-fd-accent",
          )}
          onClick={(e) => onPick(e, turn)}
        >
          <Icon />
        </MenuRadioItem>
      ))}
    </MenuRadioGroup>
  );
}
