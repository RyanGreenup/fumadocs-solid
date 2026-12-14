const HEX_RADIX = 16;
const HEX_PAIR = 2;

// Cached 2d context; `null` records that the browser could not provide one.
const cache: { context?: CanvasRenderingContext2D | null } = {};

function getContext(): CanvasRenderingContext2D | null {
  if (cache.context === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    cache.context = canvas.getContext("2d", { willReadFrequently: true });
  }
  return cache.context;
}

function isColor(value: string | undefined): value is string {
  return value !== undefined && value !== "" && CSS.supports("color", value);
}

/**
 * Convert any CSS color the browser understands (oklch, color-mix, named,
 * ...) to `#rrggbb`. ECharts parses colors itself and only knows the hex,
 * rgb and hsl forms, and the chart builders derive translucent fills from a
 * six-digit hex, so the design-system tokens (oklch) cannot be passed
 * through as written.
 *
 * A translucent color is flattened onto `backdrop`, because the result has
 * no alpha channel: without it a token such as `oklch(1 0 0 / 10%)` would
 * come out as opaque white.
 *
 * @param value - The CSS color to convert.
 * @param backdrop - The CSS color that `value` is painted over.
 * @returns The hex color, or undefined when `value` is not a color.
 */
function cssColorToHex(
  value: string | undefined,
  backdrop?: string,
): string | undefined {
  if (!isColor(value)) {
    return undefined;
  }
  const ctx = getContext();
  if (ctx === null) {
    return undefined;
  }
  ctx.clearRect(0, 0, 1, 1);
  if (isColor(backdrop)) {
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, 1, 1);
  }
  ctx.fillStyle = value;
  ctx.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = ctx.getImageData(0, 0, 1, 1).data;
  const channels = [red, green, blue].map((channel) =>
    channel.toString(HEX_RADIX).padStart(HEX_PAIR, "0"),
  );
  return `#${channels.join("")}`;
}

export { cssColorToHex };
