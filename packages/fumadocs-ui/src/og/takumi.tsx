import { container, text, type Node } from "takumi-js/helpers";
import { ImageResponse, type ImageResponseOptions } from "takumi-js/response";

export interface GenerateProps {
  title: string;
  description?: string;
  icon?: Node;
  primaryColor?: string;
  primaryTextColor?: string;
  site?: string;
}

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

export function generate({
  title,
  description,
  site,
  primaryColor = "rgba(255,150,255,0.3)",
  primaryTextColor = "rgb(255,150,255)",
  icon = container({
    style: {
      width: 56,
      height: 56,
      border: `4px solid ${primaryTextColor}`,
      borderRadius: "50%",
    },
  }),
}: GenerateProps) {
  return container({
    style: {
      display: "flex",
      flexDirection: "column",
      width: "100%",
      height: "100%",
      color: "white",
      padding: 64,
      backgroundColor: "#0c0c0c",
      borderBottom: `18px solid ${primaryColor}`,
    },
    children: [
      text(title, { fontWeight: 800, fontSize: 82 }),
      text(description ?? "", {
        fontSize: 52,
        color: "rgba(240,240,240,0.8)",
        marginTop: 16,
        paddingBottom: 28,
        borderBottom: `10px dashed ${primaryColor}`,
      }),
      container({
        style: {
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          gap: 20,
          marginTop: "auto",
          color: primaryTextColor,
        },
        children: site
          ? [icon, text(site, { fontSize: 56, fontWeight: 600 })]
          : [icon],
      }),
    ],
  });
}
