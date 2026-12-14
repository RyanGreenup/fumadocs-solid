/** Tailwind-style color names mapped to their hex values. */
const NAMED_COLORS: Record<string, string> = {
  amber: "#f59e0b",
  blue: "#3b82f6",
  cyan: "#06b6d4",
  emerald: "#10b981",
  fuchsia: "#d946ef",
  gray: "#6b7280",
  green: "#22c55e",
  indigo: "#6366f1",
  lime: "#84cc16",
  neutral: "#737373",
  orange: "#f97316",
  pink: "#ec4899",
  purple: "#a855f7",
  red: "#ef4444",
  rose: "#f43f5e",
  sky: "#0ea5e9",
  slate: "#64748b",
  stone: "#78716c",
  teal: "#14b8a6",
  violet: "#8b5cf6",
  yellow: "#eab308",
  zinc: "#71717a",
};

const FALLBACK_COLOR = "#3b82f6";

function isCssColor(value: string): boolean {
  return (
    value.startsWith("#") || value.startsWith("rgb") || value.startsWith("hsl")
  );
}

function lookupNamedColor(
  name: string,
  colorMap: Readonly<Record<string, string>> | undefined,
): string | undefined {
  const normalized = name.toLowerCase();
  return colorMap?.[normalized] ?? NAMED_COLORS[normalized];
}

/** Inputs for `resolveColor`: the requested color, an optional name map, the series index and the palette. */
interface ColorResolveOptions {
  color: string | undefined;
  colorMap?: Readonly<Record<string, string>>;
  idx: number;
  palette: readonly string[];
}

/**
 * Resolve a color string to a concrete CSS color value.
 *
 * Resolution order:
 * 1. undefined / "" -> palette cycling
 * 2. CSS color (#, rgb, hsl) -> pass-through
 * 3. Named color lookup: colorMap (if provided), then NAMED_COLORS
 * 4. Fallback -> palette cycling
 */
function resolveColor({
  color,
  colorMap,
  idx,
  palette,
}: ColorResolveOptions): string {
  const fallback = palette[idx % palette.length] ?? FALLBACK_COLOR;
  if (color === undefined || color === "") {
    return fallback;
  }
  if (isCssColor(color)) {
    return color;
  }
  return lookupNamedColor(color, colorMap) ?? fallback;
}

export { NAMED_COLORS, resolveColor };
export type { ColorResolveOptions };
