"use client";
import type { ComponentProps, CSSProperties, MouseEvent } from "react";

import { useTranslations } from "@fuma-translate/react";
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
} from "@ui-sdk/react/menu";
import Link from "fumadocs-core/link";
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
} from "lucide-react";
import { useTheme } from "next-themes";
import { flushSync } from "react-dom";

import { buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/contexts/i18n";
import { LinkItem } from "@/layouts/shared";
import { cn } from "@/utils/cn";

import { useSpaciousLayout } from "..";

const popupClass =
  "flex flex-col z-50 max-h-(--available-height) overflow-y-auto rounded-xl border bg-fd-popover text-sm text-fd-popover-foreground shadow-lg outline-hidden origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] data-starting-style:opacity-0 data-starting-style:scale-95 data-ending-style:opacity-0 data-ending-style:scale-97 data-ending-style:duration-100 motion-reduce:transition-none";

const itemClass =
  "flex w-full min-h-9 items-center gap-3 rounded-lg px-2.5 py-1.5 text-start outline-hidden transition-colors duration-100 data-highlighted:bg-fd-accent data-highlighted:text-fd-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0";

function IconLinks({ className }: { className?: string }) {
  const { menuItems } = useSpaciousLayout();

  return menuItems.map(
    (item, i) =>
      item.type === "icon" && (
        <LinkItem
          key={i}
          item={item}
          aria-label={item.label}
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon-sm" }),
            className,
          )}
        >
          {item.icon}
        </LinkItem>
      ),
  );
}

/** AI chat, language switcher and icon links move into the options menu on smaller viewports */
export function HeaderActions({ className, ...props }: ComponentProps<"div">) {
  const {
    slots,
    props: { aiChat },
  } = useSpaciousLayout();
  const t = useTranslations({ note: "AI chat button" });

  return (
    <div
      className={cn(
        "flex items-center gap-0.5 rounded-lg bg-fd-background",
        className,
      )}
      {...props}
    >
      {aiChat && !aiChat.open && (
        <button
          type="button"
          className={cn(
            buttonVariants({ variant: "ghost" }),
            "h-7.5 gap-1.5 px-2 text-fd-muted-foreground max-lg:hidden",
          )}
          onClick={() => aiChat.onOpenChange(true)}
        >
          <MessageCircleIcon className="size-4" />
          {t("Ask AI")}
        </button>
      )}
      {slots.languageSelect && (
        <slots.languageSelect.root className="h-7.5 gap-1.5 px-2 text-fd-muted-foreground max-lg:hidden">
          <LanguagesIcon className="size-4" />
          <slots.languageSelect.text />
          <ChevronDownIcon className="size-3.5 transition-transform in-data-open:rotate-180" />
        </slots.languageSelect.root>
      )}
      <IconLinks className="text-fd-muted-foreground max-lg:hidden" />
      <OptionsMenu />
    </div>
  );
}

function OptionsMenu() {
  const {
    props: { aiChat },
    slots,
    menuItems,
  } = useSpaciousLayout();
  const t = useTranslations();
  const iconLinks = menuItems.filter((item) => item.type === "icon");
  if (
    !aiChat &&
    !slots.themeSwitch &&
    !slots.languageSelect &&
    iconLinks.length === 0
  )
    return;

  return (
    <Menu>
      <MenuTrigger
        aria-label={t("Options", { note: "aria-label" })}
        className={cn(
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
        className={cn(popupClass, "w-64 *:not-first:border-t")}
      >
        {(aiChat || slots.themeSwitch) && (
          <div className="flex flex-col p-1">
            {aiChat && (
              <MenuItem
                className={cn(itemClass, "lg:hidden")}
                onSelect={() => aiChat.onOpenChange(!aiChat.open)}
              >
                <MessageCircleIcon className="text-fd-muted-foreground" />
                {t("Ask AI", { note: "AI chat button" })}
              </MenuItem>
            )}
            {slots.themeSwitch && (
              <div className="flex items-center gap-3 py-1 ps-2.5 pe-1">
                <SunMoonIcon className="size-4 text-fd-muted-foreground" />
                <span aria-hidden className="flex-1">
                  {t("Theme", { note: "site menu" })}
                </span>
                <ThemeSegments />
              </div>
            )}
          </div>
        )}
        {slots.languageSelect && <Languages className="lg:hidden" />}
        {iconLinks.length > 0 && (
          <div className="flex flex-col p-1 lg:hidden">
            {iconLinks.map((item, i) => (
              <MenuItem
                key={i}
                render={<Link href={item.url} external={item.external} />}
                className={itemClass}
              >
                <span className="flex items-center justify-center size-4">
                  {item.icon}
                </span>
                <span className="flex-1">{item.text}</span>
                {item.external && (
                  <ArrowUpRightIcon className="text-fd-muted-foreground" />
                )}
              </MenuItem>
            ))}
          </div>
        )}
      </MenuContent>
    </Menu>
  );
}

function Languages({ className }: { className?: string }) {
  const { locale, locales = [], onChange } = useI18n();
  const t = useTranslations({ note: "language switcher" });

  return (
    <div className={cn("p-1", className)}>
      <MenuSub>
        <MenuSubTrigger className={cn(itemClass, "data-open:bg-fd-accent")}>
          <LanguagesIcon className="text-fd-muted-foreground" />
          <span className="flex-1 whitespace-nowrap">{t("Language")}</span>
          <span className="truncate text-fd-muted-foreground">
            {locales.find((item) => item.locale === locale)?.name}
          </span>
          <ChevronsUpDownIcon className="size-3.5! text-fd-muted-foreground" />
        </MenuSubTrigger>
        <MenuSubContent
          sideOffset={8}
          alignOffset={-4}
          className={cn(popupClass, "min-w-44 p-1")}
        >
          <MenuRadioGroup
            value={locale}
            onValueChange={(value) => onChange?.(value)}
          >
            {locales.map((item) => (
              <MenuRadioItem
                key={item.locale}
                value={item.locale}
                closeOnSelect
                className={itemClass}
              >
                <span className="flex-1">{item.name}</span>
                <MenuItemIndicator>
                  <CheckIcon className="text-fd-primary" />
                </MenuItemIndicator>
              </MenuRadioItem>
            ))}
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
  const { theme, setTheme } = useTheme();
  const t = useTranslations({ note: "theme switcher" });
  const labels = {
    light: t("Light", { note: "aria-label" }),
    dark: t("Dark", { note: "aria-label" }),
    system: t("System", { note: "aria-label" }),
  };
  const index = themes.findIndex(([key]) => key === theme);

  function onPick(e: MouseEvent<HTMLElement>, turn: string) {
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
      value={theme}
      onValueChange={(value: string) =>
        document.startViewTransition?.(() =>
          flushSync(() => setTheme(value)),
        ) ?? setTheme(value)
      }
      aria-label={t("Toggle Theme", { note: "aria-label" })}
      className="relative flex rounded-full border bg-fd-secondary p-0.5"
    >
      {index !== -1 && (
        <span
          aria-hidden
          className="absolute top-0.5 start-0.5 size-7 rounded-full bg-fd-background shadow-sm ring-1 ring-fd-border translate-x-[calc(var(--index)*100%)] rtl:-translate-x-[calc(var(--index)*100%)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ "--index": index } as CSSProperties}
        />
      )}
      {themes.map(([key, Icon, turn]) => (
        <MenuRadioItem
          key={key}
          value={key}
          aria-label={labels[key]}
          className={cn(
            "relative flex items-center justify-center size-7 rounded-full outline-hidden transition-colors duration-150 hover:text-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring data-highlighted:text-fd-foreground [&_svg]:size-3.5",
            key === theme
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
