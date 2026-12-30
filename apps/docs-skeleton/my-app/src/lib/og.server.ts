// The `.server` suffix makes TanStack Start refuse this file in the browser bundle.
import { container, image, text } from "takumi-js/helpers";
import { defaultFallbacks, Renderer } from "takumi-js/node";

import backdrop from "@/assets/social.png?inline";

const renderer = new Renderer();
const loadFallbacks = defaultFallbacks();

/** Draws the social preview image of a page. */
export async function renderOGImage({
  site,
  title,
  description = "",
}: {
  site: string;
  title: string;
  description?: string;
}): Promise<Response> {
  const card = container({
    style: {
      display: "flex",
      flexDirection: "column",
      width: "100%",
      height: "100%",
      padding: 64,
      color: "#101d36",
    },
    children: [
      image({
        src: backdrop,
        style: {
          position: "absolute",
          inset: 0,
          width: 1200,
          height: 630,
          zIndex: -1,
        },
      }),
      text(site, {
        marginLeft: 68,
        fontSize: 36,
        fontWeight: 700,
        lineHeight: 1,
      }),
      text(title, {
        width: 610,
        marginTop: 68,
        fontSize: title.length > 32 ? 58 : 70,
        lineHeight: 1.1,
        fontWeight: 800,
        letterSpacing: -2,
        lineClamp: 3,
      }),
      text(description, {
        width: 580,
        marginTop: 24,
        fontSize: 30,
        lineHeight: 1.4,
        color: "#4b5b73",
        lineClamp: 4,
      }),
    ],
  });
  const prepared = await renderer.prepare(card, {
    width: 1200,
    height: 630,
    loadFallbacks,
  });
  const bytes = await renderer.render(prepared, { format: "webp" });
  return new Response(bytes, { headers: { "Content-Type": "image/webp" } });
}
