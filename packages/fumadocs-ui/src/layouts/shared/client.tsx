import type { JSX } from "@solidjs/web";

import { createMemo, omit } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/contexts/i18n";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import type { BaseLayoutProps } from ".";
import type { BaseSlots, BaseSlotsProps, UseProps } from "./default-slots";

import {
  createSearchTriggers,
  createNavTitle,
  createThemeSwitch,
} from "./default-slots";
import { LanguageSelect, LanguageSelectText } from "./slots/language-select";

interface BaseSlotsHook {
  useBaseSlots: (options: BaseLayoutProps) => {
    baseSlots: BaseSlots;
    baseProps: BaseSlotsProps;
  };
}

/** Creates the slots that every layout has, which read their options from `useProps`. */
function baseSlots({ useProps }: { useProps: UseProps }): BaseSlotsHook {
  const languages = { root: LanguageSelect, text: LanguageSelectText };
  const search = createSearchTriggers(useProps);
  const NavTitle = createNavTitle(useProps);
  const Theme = createThemeSwitch(useProps);

  return {
    useBaseSlots(options): ReturnType<BaseSlotsHook["useBaseSlots"]> {
      const i18n = useI18n();
      const searchToggle = createMemo(
        () => omit(options.searchToggle ?? {}, "enabled"),
        { lazy: true },
      );
      const themeSwitch = createMemo(
        () => omit(options.themeSwitch ?? {}, "enabled"),
        { lazy: true },
      );

      return {
        baseSlots: {
          get navTitle() {
            return options.slots?.navTitle ?? NavTitle;
          },
          get themeSwitch() {
            return (
              options.themeSwitch?.enabled !== false &&
              (options.slots?.themeSwitch ?? Theme)
            );
          },
          get languageSelect() {
            const isMultilingual = (i18n.locales?.length ?? 0) > 1;
            const enabled = options.i18n ?? isMultilingual;
            return (
              enabled !== false && (options.slots?.languageSelect ?? languages)
            );
          },
          get searchTrigger() {
            return (
              options.searchToggle?.enabled !== false &&
              (options.slots?.searchTrigger ?? search)
            );
          },
        },
        baseProps: {
          get nav() {
            return options.nav;
          },
          get searchToggle() {
            return searchToggle();
          },
          get themeSwitch() {
            return themeSwitch();
          },
        },
      };
    },
  };
}

/** A link to the page content, which shows only while it has keyboard focus. */
function SkipToContent(): JSX.Element {
  return (
    <a
      href="#nd-page"
      class={cn(
        buttonVariants({ variant: "secondary" }),
        "fixed top-2 start-2 z-50 rounded-lg px-3 shadow-lg not-focus-visible:sr-only",
      )}
    >
      {t("Skip to Content")}
    </a>
  );
}

export { baseSlots, SkipToContent };
export { AIChatPanel, AIChatTrigger, LayoutAIChat } from "./ai-chat";
export { isLinkItemActive, LinkItem } from "./link-item";
export type { BaseSlots, BaseSlotsProps } from "./default-slots";
