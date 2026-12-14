import "@tanstack/solid-start/server-only";
import { generate, type GenerateProps } from "fumadocs-ui/og/layout";
import { defaultFallbacks, Renderer } from "takumi-js/node";

const renderer = new Renderer();
const loadFallbacks = defaultFallbacks();

export async function renderOGImage(props: GenerateProps) {
  const image = await renderer.prepare(generate(props), {
    width: 1200,
    height: 630,
    loadFallbacks,
  });
  const bytes = await renderer.render(image, { format: "webp" });
  return new Response(bytes, { headers: { "Content-Type": "image/webp" } });
}
