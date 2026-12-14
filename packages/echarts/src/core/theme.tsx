import type { JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";

import { createContext, createMemo, useContext } from "solid-js";

import type { EchartTheme } from "./theme-defaults";

import { DEFAULT_ECHART_THEME } from "./theme-defaults";
import { useTokenTheme } from "./token-theme";

// Sentinel default for "no provider": a context with no default throws, so the
// token theme fallback is chosen by comparing against this accessor instead.
const NO_PROVIDER: Accessor<EchartTheme> = () => DEFAULT_ECHART_THEME;

const EchartThemeContext = createContext<Accessor<EchartTheme>>(NO_PROVIDER);

/** Props of `EchartThemeProvider`. */
interface EchartThemeProviderProps {
  /** Accessor so theme changes (e.g. a dark-mode flip) propagate reactively. */
  theme: Accessor<EchartTheme>;
  children: JSX.Element;
}

/**
 * Override the chart theme for the charts below. Without a provider, charts
 *  take their colors from the design-system tokens (see useTokenTheme).
 */
function EchartThemeProvider(
  props: Readonly<EchartThemeProviderProps>,
): JSX.Element {
  // Memo gives the context a stable accessor while keeping the read of
  // props.theme() inside a tracked scope.
  const theme = createMemo((): EchartTheme => props.theme());
  return (
    <EchartThemeContext value={theme}>{props.children}</EchartThemeContext>
  );
}

/**
 * Read the ambient chart theme: the nearest EchartThemeProvider, or else the
 *  theme resolved from the design-system tokens. Call the returned accessor
 *  inside memos/effects so option builders re-run when the theme changes.
 */
function useEchartTheme(): Accessor<EchartTheme> {
  const provided = useContext(EchartThemeContext);
  return provided === NO_PROVIDER ? useTokenTheme() : provided;
}

export { DEFAULT_ECHART_THEME } from "./theme-defaults";
export { EchartThemeProvider, useEchartTheme };
export type { EchartTheme, EchartTooltipColors } from "./theme-defaults";
export type { EchartThemeProviderProps };
