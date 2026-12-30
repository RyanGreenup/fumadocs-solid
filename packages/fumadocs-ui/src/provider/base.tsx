import type { JSX } from "@solidjs/web";

import { Preferences } from "@ui-sdk/solid/preferences";
import { Show } from "solid-js";

import type { I18nProviderProps } from "@/contexts/i18n";
import type { SearchProviderProps } from "@/contexts/search";

import { I18nProvider } from "@/contexts/i18n";
import { SearchProvider } from "@/contexts/search";
import { colorScheme, setColorScheme, useTheme } from "@/provider/color-scheme";
import { useHotKey } from "@/utils/hotkey";

interface SearchOptions extends Omit<SearchProviderProps, "children"> {
  /**
   * Enable search functionality
   *
   * @default `true`
   */
  enabled?: boolean;
}

interface ThemeOptions {
  /**
   * Apply the saved color scheme to `<html>` as `data-color-scheme`
   *
   * @default true
   */
  enabled?: boolean;

  /**
   * Hotkey for toggling between light/dark mode, pass `false` to disable it.
   *
   * It is ignored while typing in an editable element (e.g. `<input />`), or when a dialog is opened.
   *
   * @default `d`
   */
  hotKey?: string | ((e: KeyboardEvent) => boolean) | false;
}

interface RootProviderProps {
  /**
   * @deprecated No effect, components read the direction from the page
   */
  dir?: "rtl" | "ltr";

  /**
   * Options for the search dialog, or for replacing it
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
}): undefined {
  const theme = useTheme();

  useHotKey(
    (e) => {
      const { hotKey } = props;
      // a custom function is responsible for its own modifiers
      const matched =
        typeof hotKey === "string"
          ? !e.metaKey &&
            !e.ctrlKey &&
            !e.altKey &&
            e.key.toLowerCase() === hotKey.toLowerCase()
          : hotKey(e);
      if (!matched) {
        return;
      }

      e.preventDefault();
      setColorScheme(theme.resolvedTheme === "dark" ? "light" : "dark");
    },
    { ignoreTyping: true },
  );
}

/** Provides search, the color scheme and the locale to the layouts. */
function RootProvider(props: RootProviderProps): JSX.Element {
  const Content = (): JSX.Element => (
    <Show when={props.search?.enabled !== false} fallback={props.children}>
      <SearchProvider {...props.search}>{props.children}</SearchProvider>
    </Show>
  );
  const Themed = (): JSX.Element => (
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

export type { RootProviderProps };
export { RootProvider };
export {
  colorScheme,
  setColorScheme,
  useTheme,
  type UseThemeProps,
} from "@/provider/color-scheme";
