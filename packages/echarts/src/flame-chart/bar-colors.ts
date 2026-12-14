// oxlint-disable no-magic-numbers -- palettes and color scales are tables of numbers

import type { Rgb } from "./rgb-color";
import type { ColorScheme, LevelItem } from "./types";

import { murmurhash3 } from "./murmur3";
import { getPackageName } from "./package-name";
import { brighten, hslToRgb, lighten, mixRgb, rgbCss } from "./rgb-color";

// Colors taken from Pyroscope by way of Grafana
const PACKAGE_COLORS: readonly Rgb[] = [
  hslToRgb(24, 69, 60),
  hslToRgb(34, 65, 65),
  hslToRgb(194, 52, 61),
  hslToRgb(163, 45, 55),
  hslToRgb(211, 48, 60),
  hslToRgb(246, 40, 65),
  hslToRgb(305, 63, 79),
  hslToRgb(47, 100, 73),
  [183, 219, 171],
  [244, 213, 152],
  [78, 146, 249],
  [249, 186, 143],
  [242, 145, 145],
  [130, 181, 216],
  [229, 168, 226],
  [174, 162, 224],
  [154, 196, 138],
  [242, 201, 109],
  [101, 197, 219],
  [249, 147, 78],
  [234, 100, 96],
  [81, 149, 206],
  [214, 131, 206],
  [128, 110, 183],
];

const NEUTRAL: Rgb = [148, 142, 142];
type DiffRange = readonly [decrease: Rgb, neutral: Rgb, increase: Rgb];
const DIFF_DEFAULT: DiffRange = [[0, 170, 0], NEUTRAL, [200, 0, 0]];
const DIFF_COLOR_BLIND: DiffRange = [[26, 133, 255], NEUTRAL, [220, 50, 32]];

const FULL_DIFF = 100;
const LIGHT_THEME_BRIGHTEN = 15;
const ABOVE_FOCUS_LIGHTEN = 15;

/** The values that place a bar on the value color scale. */
interface ValueColorInput {
  value: number;
  totalTicks: number;
  rangeMin: number;
  rangeMax: number;
}

/** The left and right values of a bar and of the whole profile. */
interface DiffColorInput {
  ticks: number;
  ticksRight: number;
  totalTicks: number;
  totalTicksRight: number;
  colorScheme: ColorScheme;
}

/** Everything that decides the color of the bars of one tree. */
interface ColorFunctionConfig {
  /** Total of the view, or of the profile for a diff. */
  totalTicks: number;
  totalTicksRight: number | undefined;
  colorScheme: ColorScheme;
  isLight: boolean;
  mutedColor: string;
  rangeMin: number;
  rangeMax: number;
  /** Labels that match the search. Undefined when there is no search. */
  matchedLabels: ReadonlySet<string> | undefined;
  /** Level of the focused bar. Bars above it are drawn lighter. */
  topLevel: number;
}

/**
 * Colors a bar by its share of the view: yellow for a small share, red for a
 * large one. The share is divided by the zoom range, so the focused bar gets
 * the most intense color.
 */
function getBarColorByValue(input: Readonly<ValueColorInput>): Rgb {
  const share = input.value / input.totalTicks;
  const intensity = Math.min(1, share / (input.rangeMax - input.rangeMin));
  return hslToRgb(50 - 50 * intensity, 100, 65 + 7 * intensity);
}

const packageColorCache = new Map<string, Rgb>();

/** Colors a bar by its package, so every symbol of a package matches. */
function getBarColorByPackage(label: string, isLight: boolean): Rgb {
  const key = `${isLight ? "light" : "dark"}:${label}`;
  const cached = packageColorCache.get(key);
  if (cached !== undefined) {
    return cached;
  }
  const hash = murmurhash3(getPackageName(label));
  const base = PACKAGE_COLORS[hash % PACKAGE_COLORS.length] ?? NEUTRAL;
  const color = isLight ? brighten(base, LIGHT_THEME_BRIGHTEN) : base;
  packageColorCache.set(key, color);
  return color;
}

const diffRange = (colorScheme: ColorScheme): DiffRange =>
  colorScheme === "diffColorBlind" ? DIFF_COLOR_BLIND : DIFF_DEFAULT;

/**
 * Maps a percent change to a color: the decrease color at -100, neutral at
 * 0, the increase color at +100, clamped outside that range.
 */
function diffScale(colorScheme: ColorScheme, diff: number): Rgb {
  const [decrease, neutral, increase] = diffRange(colorScheme);
  if (Number.isNaN(diff)) {
    return neutral;
  }
  const clamped = Math.max(-FULL_DIFF, Math.min(FULL_DIFF, diff));
  return clamped <= 0
    ? mixRgb(decrease, neutral, (clamped + FULL_DIFF) / FULL_DIFF)
    : mixRgb(neutral, increase, clamped / FULL_DIFF);
}

const percentOf = (ticks: number, total: number): number =>
  Math.round((10_000 * ticks) / total) / 100;

/** Colors a bar by how its share changed between the two sides of a diff. */
function getBarColorByDiff(input: Readonly<DiffColorInput>): Rgb {
  const ticksLeft = input.ticks - input.ticksRight;
  const totalTicksLeft = input.totalTicks - input.totalTicksRight;
  if (input.totalTicksRight === 0 || totalTicksLeft === 0) {
    // One side has no data, so there is nothing to compare
    return diffScale(input.colorScheme, 0);
  }
  const left = percentOf(ticksLeft, totalTicksLeft);
  const right = percentOf(input.ticksRight, input.totalTicksRight);
  return diffScale(input.colorScheme, ((right - left) / left) * FULL_DIFF);
}

const isDiffScheme = (colorScheme: ColorScheme): boolean =>
  colorScheme === "default" || colorScheme === "diffColorBlind";

const baseColor = (
  config: Readonly<ColorFunctionConfig>,
  item: Readonly<LevelItem>,
  label: string,
): Rgb => {
  if (item.valueRight !== undefined && isDiffScheme(config.colorScheme)) {
    return getBarColorByDiff({
      colorScheme: config.colorScheme,
      ticks: item.value,
      ticksRight: item.valueRight,
      totalTicks: config.totalTicks,
      totalTicksRight: config.totalTicksRight ?? 0,
    });
  }
  if (config.colorScheme === "valueBased") {
    return getBarColorByValue({
      rangeMax: config.rangeMax,
      rangeMin: config.rangeMin,
      totalTicks: config.totalTicks,
      value: item.value,
    });
  }
  return getBarColorByPackage(label, config.isLight);
};

/**
 * Builds the function that colors the bars of one tree. With a search, the
 * bars that do not match are muted. Without one, the bars above the focused
 * bar are lightened.
 */
function makeColorFunction(
  config: Readonly<ColorFunctionConfig>,
): (item: Readonly<LevelItem>, label: string) => string {
  return (item, label) => {
    const color = baseColor(config, item, label);
    if (config.matchedLabels !== undefined) {
      return config.matchedLabels.has(label)
        ? rgbCss(color)
        : config.mutedColor;
    }
    return item.level >= config.topLevel
      ? rgbCss(color)
      : rgbCss(lighten(color, ABOVE_FOCUS_LIGHTEN));
  };
}

const stops = (colors: readonly Rgb[]): string =>
  colors.map((color) => rgbCss(color)).join(", ");

const valueStop = (value: number): Rgb =>
  getBarColorByValue({ rangeMax: 1, rangeMin: 0, totalTicks: 100, value });

const PACKAGE_GRADIENT_STOPS = [0, 2, 6, 7, 8].map(
  (index) => PACKAGE_COLORS[index] ?? NEUTRAL,
);

/** A CSS gradient that previews each color scheme, for legends. */
const COLOR_SCHEME_GRADIENTS: Readonly<Record<ColorScheme, string>> = {
  default: `linear-gradient(90deg, ${stops(DIFF_DEFAULT)})`,
  diffColorBlind: `linear-gradient(90deg, ${stops(DIFF_COLOR_BLIND)})`,
  packageBased: `linear-gradient(90deg, ${stops(PACKAGE_GRADIENT_STOPS)})`,
  valueBased: `linear-gradient(90deg, ${stops([valueStop(1), valueStop(100)])})`,
};

export {
  COLOR_SCHEME_GRADIENTS,
  diffScale,
  getBarColorByDiff,
  getBarColorByPackage,
  getBarColorByValue,
  makeColorFunction,
};
export type { ColorFunctionConfig, DiffColorInput, ValueColorInput };
