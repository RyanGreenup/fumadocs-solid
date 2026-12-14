"use client";
import {
  type ColorSchemeValue,
  createColorScheme,
  createLocalStorage,
} from "@ui-sdk/core";
import { usePreference } from "@ui-sdk/react/preferences";
import { flushSync } from "react-dom";

export type { ColorSchemeValue };

/** the page's color scheme, saved under the key `next-themes` used so earlier choices carry over */
export const colorScheme = createColorScheme({
  storage: createLocalStorage("theme"),
  global: true,
});

const schemes: readonly ColorSchemeValue[] = ["light", "dark", "system"];

/** changes the color scheme inside a view transition, where the browser supports one */
export function setColorScheme(next: ColorSchemeValue): void {
  const apply = () => {
    flushSync(() => colorScheme.set(next));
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
  const { value, resolved, system } = usePreference(colorScheme);

  return {
    theme: value,
    resolvedTheme: resolved === "unknown" ? undefined : resolved,
    systemTheme: system === "unknown" ? undefined : system,
    themes: schemes,
    setTheme: (theme) => colorScheme.set(theme),
  };
}
