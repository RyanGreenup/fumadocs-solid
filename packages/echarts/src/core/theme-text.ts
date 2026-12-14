import type { EChartsOption } from "echarts";

type Part = Record<string, unknown>;

function isPart(value: unknown): value is Part {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Put `color` under `part[key]` unless the option already sets one there.
function withTextColor(part: Part, key: string, color: string): Part {
  const current = part[key];
  return { ...part, [key]: { color, ...(isPart(current) ? current : {}) } };
}

function mapParts(value: unknown, paint: (part: Part) => Part): unknown {
  if (Array.isArray(value)) {
    return value.map((entry: unknown) =>
      isPart(entry) ? paint(entry) : entry,
    );
  }
  return isPart(value) ? paint(value) : value;
}

/**
 * Color the text ECharts draws on the canvas (axis labels, axis names and
 * legend entries) with the theme's text color. ECharts otherwise uses a
 * fixed gray that does not follow dark mode. Colors that the option sets
 * itself are kept.
 *
 * @param option - The chart option.
 * @param color - The concrete text color.
 * @returns A copy of the option with the text colors filled in.
 */
export function applyThemeText(
  option: EChartsOption,
  color: string,
): EChartsOption {
  const paintAxis = (axis: Part): Part =>
    withTextColor(
      withTextColor(axis, "axisLabel", color),
      "nameTextStyle",
      color,
    );
  const paintLegend = (legend: Part): Part =>
    withTextColor(legend, "textStyle", color);
  const source: Part = option;
  const themed: Part = { ...source };
  for (const key of ["xAxis", "yAxis"]) {
    if (key in source) {
      themed[key] = mapParts(source[key], paintAxis);
    }
  }
  if ("legend" in source) {
    themed["legend"] = mapParts(source["legend"], paintLegend);
  }
  return themed;
}
