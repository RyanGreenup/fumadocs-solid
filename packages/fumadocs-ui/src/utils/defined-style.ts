import type { ComponentProps } from "@solidjs/web";

type Style = ComponentProps<"div">["style"];

/**
 * Drops the `false` that Solid accepts to remove a style, which ui-sdk parts do not.
 *
 * @param style - The style a caller passed.
 * @returns The style, or `undefined` when there is none.
 */
export function definedStyle(style: Style): Exclude<Style, false> {
  return style === false ? undefined : style;
}
