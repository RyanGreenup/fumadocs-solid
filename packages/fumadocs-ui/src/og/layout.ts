import type { ContainerNode, Node } from "takumi-js/helpers";

import { container, text } from "takumi-js/helpers";

export interface GenerateProps {
  title: string;
  description?: string;
  icon?: Node;
  primaryColor?: string;
  primaryTextColor?: string;
  site?: string;
}

/** Lays out the default Open Graph image. */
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
}: GenerateProps): ContainerNode {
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
        children:
          site !== undefined && site !== ""
            ? [icon, text(site, { fontSize: 56, fontWeight: 600 })]
            : [icon],
      }),
    ],
  });
}
