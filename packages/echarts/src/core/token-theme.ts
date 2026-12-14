import type { Accessor } from "solid-js";

import { createMemo, createRoot, runWithOwner } from "solid-js";

import type { EchartTheme } from "./theme-defaults";

import { cssColorToHex } from "./color-to-hex";
import { createResolvedCssVars } from "./css-vars";
import { DEFAULT_ECHART_THEME } from "./theme-defaults";

/*
 * The design-system tokens a chart is painted from. The design system
 * owns color and dark mode, so a chart with no EchartThemeProvider reads
 * these and follows the active theme and color scheme.
 */
const PALETTE_TOKENS = [
  "--chart-1",
  "--chart-2",
  "--chart-3",
  "--chart-4",
  "--chart-5",
] as const;

const TOKENS = [
  ...PALETTE_TOKENS,
  "--background",
  "--border",
  "--muted-foreground",
  "--popover",
  "--popover-foreground",
] as const;

/**
 * Build a chart theme from resolved design-system tokens. A token that is
 * missing or is not a color keeps the DEFAULT_ECHART_THEME value.
 *
 * @param vars - Custom property values, keyed by property name.
 * @returns The chart theme.
 */
function buildTokenTheme(vars: Readonly<Record<string, string>>): EchartTheme {
  const backdrop = vars["--background"];
  const hex = (token: string, fallback: string): string =>
    cssColorToHex(vars[token], backdrop) ?? fallback;
  const palette = PALETTE_TOKENS.map((token) =>
    cssColorToHex(vars[token], backdrop),
  ).filter((color): color is string => color !== undefined);
  const fallback = DEFAULT_ECHART_THEME;
  const border = hex("--border", fallback.axisLineColor);

  return {
    axisLineColor: border,
    colorMap: fallback.colorMap,
    palette: palette.length > 0 ? palette : fallback.palette,
    splitLineColor: hex("--border", fallback.splitLineColor),
    textColor: hex("--muted-foreground", fallback.textColor),
    tooltip: {
      backgroundColor: hex("--popover", fallback.tooltip.backgroundColor),
      borderColor: hex("--border", fallback.tooltip.borderColor),
      textColor: hex("--popover-foreground", fallback.tooltip.textColor),
    },
  };
}

const FALLBACK_THEME: Accessor<EchartTheme> = () => DEFAULT_ECHART_THEME;

const holder: { shared?: Accessor<EchartTheme> } = {};

/**
 * The chart theme read from the design-system tokens on the root element.
 * It updates when the theme or the color scheme changes. All charts share
 * one set of listeners, which live for the life of the page.
 *
 * @returns An accessor for the token theme.
 */
function useTokenTheme(): Accessor<EchartTheme> {
  if (typeof document === "undefined") {
    return FALLBACK_THEME;
  }
  // No owner: a root made under the first chart would be disposed with it,
  // and the other charts would be left with a dead theme.
  // oxlint-disable-next-line unicorn/no-null -- Solid's runWithOwner takes null to mean "no owner"
  holder.shared ??= runWithOwner(null, () =>
    createRoot(() => {
      const vars = createResolvedCssVars(TOKENS);
      return createMemo(() => buildTokenTheme(vars()));
    }),
  );
  return holder.shared;
}

export { buildTokenTheme, useTokenTheme };
