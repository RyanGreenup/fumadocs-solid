// oxlint-disable no-magic-numbers -- the color space conversions are defined by these numbers

/** Red, green and blue channels, each 0 to 255. */
type Rgb = readonly [red: number, green: number, blue: number];

const CHANNEL_MAX = 255;

/**
 * Converts hue (degrees), saturation and lightness (percent) to RGB.
 */
function hslToRgb(hue: number, saturation: number, lightness: number): Rgb {
  const sat = saturation / 100;
  const light = lightness / 100;
  const chroma = sat * Math.min(light, 1 - light);
  const channel = (offset: number): number => {
    const position = (offset + hue / 30) % 12;
    const value =
      light - chroma * Math.max(-1, Math.min(position - 3, 9 - position, 1));
    return Math.round(value * CHANNEL_MAX);
  };
  return [channel(0), channel(8), channel(4)];
}

const hueOf = (rgb: Rgb, max: number, delta: number): number => {
  const [red, green, blue] = rgb;
  if (max === red) {
    return ((green - blue) / delta + (green < blue ? 6 : 0)) * 60;
  }
  if (max === green) {
    return ((blue - red) / delta + 2) * 60;
  }
  return ((red - green) / delta + 4) * 60;
};

/** Converts RGB to hue (degrees), saturation and lightness (percent). */
function rgbToHsl(rgb: Rgb): [hue: number, sat: number, light: number] {
  const [red, green, blue] = rgb;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const light = (max + min) / 2 / CHANNEL_MAX;
  if (max === min) {
    return [0, 0, light * 100];
  }
  const delta = (max - min) / CHANNEL_MAX;
  const sum = (max + min) / CHANNEL_MAX;
  const sat = light > 0.5 ? delta / (2 - sum) : delta / sum;
  return [hueOf(rgb, max, max - min), sat * 100, light * 100];
}

/** Adds `amount` percent to the lightness, as tinycolor's `lighten` does. */
function lighten(rgb: Rgb, amount: number): Rgb {
  const [hue, sat, light] = rgbToHsl(rgb);
  return hslToRgb(hue, sat, Math.min(100, light + amount));
}

/** Adds `amount` percent of 255 to every channel, as tinycolor's `brighten`. */
function brighten(rgb: Rgb, amount: number): Rgb {
  const delta = Math.round(CHANNEL_MAX * (amount / 100));
  const clamp = (value: number): number =>
    Math.max(0, Math.min(CHANNEL_MAX, value + delta));
  return [clamp(rgb[0]), clamp(rgb[1]), clamp(rgb[2])];
}

/** Blends two colors: `ratio` 0 gives `from`, 1 gives `to`. */
function mixRgb(from: Rgb, to: Rgb, ratio: number): Rgb {
  const blend = (start: number, end: number): number =>
    Math.round(start + (end - start) * ratio);
  return [blend(from[0], to[0]), blend(from[1], to[1]), blend(from[2], to[2])];
}

/** Formats a color as a CSS `rgb()` value. */
function rgbCss(rgb: Rgb): string {
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

export { brighten, hslToRgb, lighten, mixRgb, rgbCss, rgbToHsl };
export type { Rgb };
