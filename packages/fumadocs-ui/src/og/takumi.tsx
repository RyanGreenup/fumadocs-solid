import { ImageResponse, type ImageResponseOptions } from "takumi-js/response";

import { generate, type GenerateProps } from "./layout";

export { generate, type GenerateProps };

export function generateOGImage(options: GenerateProps & ImageResponseOptions) {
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
