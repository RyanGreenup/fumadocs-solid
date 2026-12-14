import type { Accessor } from "solid-js";

import type { EchartTheme } from "../core/theme";
import type { ComboSeriesConfig } from "./types";

import { resolveColor } from "../helpers/resolve-color";

interface ComboColorMapsLocal {
  barSeries: ComboSeriesConfig;
  lineSeries: ComboSeriesConfig;
}

interface ResolveColorArgs {
  colorMap: Readonly<Record<string, string>>;
  palette: readonly string[];
}

function resolveBarColors(
  local: ComboColorMapsLocal,
  args: ResolveColorArgs,
): string[] {
  return local.barSeries.categories.map((_cat, colorIdx) =>
    resolveColor({
      ...args,
      color: local.barSeries.colors?.[colorIdx],
      idx: colorIdx,
    }),
  );
}

function resolveLineColors(
  local: ComboColorMapsLocal,
  args: ResolveColorArgs,
): string[] {
  return local.lineSeries.categories.map((_cat, colorIdx) =>
    resolveColor({
      ...args,
      color: local.lineSeries.colors?.[colorIdx],
      idx: colorIdx + local.barSeries.categories.length,
    }),
  );
}

function resolveAllCategories(local: ComboColorMapsLocal): string[] {
  return [...local.barSeries.categories, ...local.lineSeries.categories];
}

function buildColorByCategory(
  local: ComboColorMapsLocal,
  args: ResolveColorArgs,
): Map<string, string> {
  const categoryColorMap = new Map<string, string>();
  const bars = resolveBarColors(local, args);
  const lines = resolveLineColors(local, args);

  for (const [colorIdx, category] of local.barSeries.categories.entries()) {
    categoryColorMap.set(category, bars[colorIdx] ?? "");
  }
  for (const [colorIdx, category] of local.lineSeries.categories.entries()) {
    categoryColorMap.set(category, lines[colorIdx] ?? "");
  }

  return categoryColorMap;
}

function buildSeriesTypeByCategory(
  local: ComboColorMapsLocal,
): Map<string, "bar" | "line"> {
  const typeMap = new Map<string, "bar" | "line">();
  for (const category of local.barSeries.categories) {
    typeMap.set(category, "bar");
  }
  for (const category of local.lineSeries.categories) {
    typeMap.set(category, "line");
  }
  return typeMap;
}

/** The accessors that resolve each series color, category and series type; every read stays reactive. */
interface ComboColorMaps {
  allCategories: () => string[];
  barColors: () => string[];
  colorByCategory: () => Map<string, string>;
  lineColors: () => string[];
  seriesTypeByCategory: () => Map<string, "bar" | "line">;
}

/**
 * Builds accessors for the bar and line colors, the category list, the color
 * of each category and the series type of each category. The theme is read
 * inside each accessor, so palette changes stay reactive.
 */
function buildComboColorMaps(
  local: { barSeries: ComboSeriesConfig; lineSeries: ComboSeriesConfig },
  theme: Accessor<EchartTheme>,
): ComboColorMaps {
  // Read the theme inside each accessor so palette changes stay reactive.
  const colorArgs = (): ResolveColorArgs => ({
    colorMap: theme().colorMap,
    palette: theme().palette,
  });

  const barColors = (): string[] => resolveBarColors(local, colorArgs());
  const lineColors = (): string[] => resolveLineColors(local, colorArgs());
  const allCategories = (): string[] => resolveAllCategories(local);
  const colorByCategory = (): Map<string, string> =>
    buildColorByCategory(local, colorArgs());
  const seriesTypeByCategory = (): Map<string, "bar" | "line"> =>
    buildSeriesTypeByCategory(local);

  return {
    allCategories,
    barColors,
    colorByCategory,
    lineColors,
    seriesTypeByCategory,
  };
}

export { buildComboColorMaps };
export type { ComboColorMaps };
