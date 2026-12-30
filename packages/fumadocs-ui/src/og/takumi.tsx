import type { ImageResponseOptions } from "takumi-js/response";

import { ImageResponse } from "takumi-js/response";

import type { GenerateProps } from "./layout";

import { generate } from "./layout";

export type { GenerateProps } from "./layout";
export { generate } from "./layout";

/** Renders the default Open Graph image as a 1200 by 630 response. */
export function generateOGImage(
  options: GenerateProps & ImageResponseOptions,
): ImageResponse {
  const {
    title,
    description,
    icon,
    site,
    primaryColor,
    primaryTextColor,
    ...rest
  } = options;
  return new ImageResponse(
    generate({
      title,
      description,
      icon,
      site,
      primaryColor,
      primaryTextColor,
    }),
    { width: 1200, height: 630, ...rest },
  );
}
