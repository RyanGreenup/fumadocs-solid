import type { JSX } from "@solidjs/web";

import { Preferences } from "@ui-sdk/solid/preferences";
import { Show } from "solid-js";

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

  children?: JSX.Element;
}

/**
 * Toggle between light/dark mode with a hotkey.
 */
function ThemeHotKey(props: {
  hotKey: Exclude<ThemeOptions["hotKey"], false | undefined>;
}) {
  const theme = useTheme();

  useHotKey(
    (e) => {
      const hotKey = props.hotKey;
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
      setColorScheme(theme.resolvedTheme === "dark" ? "light" : "dark");
    },
    { ignoreTyping: true },
  );

  return null;
}

export function RootProvider(props: RootProviderProps) {
  const Content = () => (
    <Show when={props.search?.enabled !== false} fallback={props.children}>
      <SearchProvider {...props.search}>{props.children}</SearchProvider>
    </Show>
  );
  const Themed = () => (
    <Show when={props.theme?.enabled !== false} fallback={<Content />}>
      <Preferences preferences={[colorScheme]}>
        <Show when={props.theme?.hotKey ?? "d"}>
          {(hotKey) => <ThemeHotKey hotKey={hotKey()} />}
        </Show>
        <Content />
      </Preferences>
    </Show>
  );
  return (
    <Show when={props.i18n} fallback={<Themed />}>
      {(i18n) => (
        <I18nProvider {...i18n()}>
          <Themed />
        </I18nProvider>
      )}
    </Show>
  );
}

export {
  colorScheme,
  setColorScheme,
  useTheme,
  type UseThemeProps,
} from "@/provider/color-scheme";
