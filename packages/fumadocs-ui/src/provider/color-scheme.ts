import {
  type ColorSchemeValue,
  createColorScheme,
  createLocalStorage,
} from "@ui-sdk/core";
import { usePreference } from "@ui-sdk/solid/preferences";
import { flush } from "solid-js";

export type { ColorSchemeValue };

export const colorScheme = createColorScheme({
  storage: createLocalStorage("theme"),
  global: true,
});

const schemes: readonly ColorSchemeValue[] = ["light", "dark", "system"];

/** changes the color scheme inside a view transition, where the browser supports one */
export function setColorScheme(next: ColorSchemeValue): void {
  const apply = () => {
    colorScheme.set(next);
    flush();
  };
  if (document.startViewTransition) document.startViewTransition(apply);
  else apply();
}

export interface UseThemeProps {
  /** the choice: `light`, `dark` or `system` */
  theme: ColorSchemeValue;
  /** the scheme that shows, unknown on the server and before hydration */
  resolvedTheme?: "light" | "dark";
  /** what the device prefers, unknown on the server and before hydration */
  systemTheme?: "light" | "dark";
  themes: readonly ColorSchemeValue[];
  setTheme: (theme: ColorSchemeValue) => void;
}

export function useTheme(): UseThemeProps {
  const state = usePreference(colorScheme);

  return {
    get theme() {
      return state().value;
    },
    get resolvedTheme() {
      const { resolved } = state();
      return resolved === "unknown" ? undefined : resolved;
    },
    get systemTheme() {
      const { system } = state();
      return system === "unknown" ? undefined : system;
    },
    themes: schemes,
    setTheme: (theme) => colorScheme.set(theme),
  };
}
