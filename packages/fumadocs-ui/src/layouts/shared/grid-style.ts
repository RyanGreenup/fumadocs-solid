import type { ComponentProps, JSX } from "@solidjs/web";

/** Adds a caller's own style after the grid of a layout. */
export function gridStyle(
  grid: Record<string, string>,
  custom: ComponentProps<"div">["style"],
): string | JSX.CSSProperties {
  if (typeof custom !== "string") {
    return { ...grid, ...custom };
  }
  const own = Object.entries(grid).map(([key, value]) => `${key}:${value};`);
  return own.join("") + custom;
}
