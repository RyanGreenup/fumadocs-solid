import type { Accessor } from "solid-js";

import { createMemo, createSignal, onCleanup } from "solid-js";

import { cssColorToHex } from "../core/color-to-hex";
import { createResolvedCssVars } from "../core/css-vars";
import { FALLBACK_MUTED, FALLBACK_STROKE } from "./constants";

/** The colors a flame chart takes from the page's theme. */
interface FlameTheme {
  /** Whether the page background is light. Package colors are brightened. */
  isLight: boolean;
  /** Fill of the bars that are too narrow or do not match the search. */
  muted: string;
  /** The page background, drawn around each bar as a thin gap. */
  stroke: string;
}

const TOKENS = ["--background", "--muted"] as const;
const HEX_RADIX = 16;
const HEX_PAIR = 2;
const CHANNEL_MAX = 255;
const LIGHT_THRESHOLD = 0.5;
// Rec. 601 luma weights
const RED_WEIGHT = 0.299;
const GREEN_WEIGHT = 0.587;
const BLUE_WEIGHT = 0.114;

// One channel of a `#rrggbb` color, 0 to 1
const channel = (hex: string, index: number): number => {
  const start = 1 + index * HEX_PAIR;
  const value = Number.parseInt(hex.slice(start, start + HEX_PAIR), HEX_RADIX);
  return value / CHANNEL_MAX;
};

const isLightHex = (hex: string): boolean => {
  const luma =
    RED_WEIGHT * channel(hex, 0) +
    GREEN_WEIGHT * channel(hex, 1) +
    BLUE_WEIGHT * channel(hex, 2);
  return luma > LIGHT_THRESHOLD;
};

/**
 * Resolves the flame chart colors from the design-system tokens
 * `--background` and `--muted`, and follows theme changes. Call it under a
 * component, since it removes its listeners on cleanup.
 */
function createFlameTheme(): Accessor<FlameTheme> {
  const vars = createResolvedCssVars(TOKENS);
  return createMemo((): FlameTheme => {
    const background = vars()["--background"];
    const stroke = cssColorToHex(background) ?? FALLBACK_STROKE;
    return {
      isLight: isLightHex(stroke),
      muted: cssColorToHex(vars()["--muted"], background) ?? FALLBACK_MUTED,
      stroke,
    };
  });
}

/**
 * Follows `devicePixelRatio`, which changes when the page is zoomed or moves
 * to another screen. A canvas has to be recreated to stay sharp.
 */
function createPixelRatio(): Accessor<number> {
  const [ratio, setRatio] = createSignal(globalThis.devicePixelRatio);
  const watched: { media?: MediaQueryList } = {};
  // A resolution query matches one ratio, so it is replaced after it fires
  const onChange = (): void => {
    setRatio(globalThis.devicePixelRatio);
    watch();
  };
  function watch(): void {
    watched.media?.removeEventListener("change", onChange);
    watched.media = globalThis.matchMedia(
      `(resolution: ${globalThis.devicePixelRatio}dppx)`,
    );
    watched.media.addEventListener("change", onChange);
  }
  watch();
  onCleanup(() => {
    watched.media?.removeEventListener("change", onChange);
  });
  return ratio;
}

export { createFlameTheme, createPixelRatio };
export type { FlameTheme };
