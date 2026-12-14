"use client";

import type { ReactNode } from "react";

import { Preferences } from "@ui-sdk/react/preferences";

import { I18nProvider, type I18nProviderProps } from "@/contexts/i18n";
import { SearchProvider, type SearchProviderProps } from "@/contexts/search";
import { colorScheme, setColorScheme, useTheme } from "@/provider/color-scheme";
import { useHotKey } from "@/utils/hotkey";

interface SearchOptions extends Omit<SearchProviderProps, "children"> {
  /**
   * Enable search functionality
   *
   * @defaultValue `true`
   */
  enabled?: boolean;
}

interface ThemeOptions {
  /**
   * Apply the saved color scheme to `<html>` as `data-color-scheme`
   *
   * @defaultValue true
   */
  enabled?: boolean;

  /**
   * Hotkey for toggling between light/dark mode, pass `false` to disable it.
   *
   * It is ignored while typing in an editable element (e.g. `<input />`), or when a dialog is opened.
   *
   * @defaultValue `d`
   */
  hotKey?: string | ((e: KeyboardEvent) => boolean) | false;
}

export interface RootProviderProps {
  /**
   * @deprecated No effect, components read the direction from the page
   */
  dir?: "rtl" | "ltr";

  /**
   * @remarks `SearchProviderProps`
   */
  search?: Partial<SearchOptions>;

  /**
   * Color scheme options
   */
  theme?: ThemeOptions;

  i18n?: Omit<I18nProviderProps, "children">;

  children?: ReactNode;
}

/**
 * Toggle between light/dark mode with a hotkey.
 */
function ThemeHotKey({
  hotKey,
}: {
  hotKey: Exclude<ThemeOptions["hotKey"], false | undefined>;
}) {
  const { resolvedTheme } = useTheme();

  useHotKey(
    (e) => {
      // a custom function is responsible for its own modifiers
      const matched =
        typeof hotKey === "string"
          ? !e.metaKey &&
            !e.ctrlKey &&
            !e.altKey &&
            e.key.toLowerCase() === hotKey.toLowerCase()
          : hotKey(e);
      if (!matched) return;

      e.preventDefault();
      setColorScheme(resolvedTheme === "dark" ? "light" : "dark");
    },
    { ignoreTyping: true },
  );

  return null;
}

export function RootProvider({
  children,
  theme = {},
  search,
  i18n,
}: RootProviderProps) {
  let body = children;

  if (search?.enabled !== false) {
    body = <SearchProvider {...search}>{body}</SearchProvider>;
  }

  if (theme?.enabled !== false) {
    const { hotKey = "d" } = theme;

    body = (
      <Preferences preferences={[colorScheme]}>
        {hotKey !== false && <ThemeHotKey hotKey={hotKey} />}
        {body}
      </Preferences>
    );
  }

  if (i18n) {
    body = <I18nProvider {...i18n}>{body}</I18nProvider>;
  }

  return body;
}

export {
  colorScheme,
  setColorScheme,
  useTheme,
  type UseThemeProps,
} from "@/provider/color-scheme";
