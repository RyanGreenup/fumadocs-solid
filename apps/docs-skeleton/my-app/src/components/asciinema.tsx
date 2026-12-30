import type { AsciinemaPlayerProps } from "@ryangreenup/asciinema";
import type { JSX } from "@solidjs/web";

import { render } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "../lib/cn";
import { drawLoaded } from "../lib/draw-loaded";

type DocsAsciinemaProps = Omit<AsciinemaPlayerProps, "class"> & {
  class?: string;
};

/**
 * Plays a terminal recording, for MDX.
 *
 * The player draws in the browser only, so the server renders an empty box
 * and the player is loaded and created into it after hydration.
 */
function AsciinemaPlayer(props: DocsAsciinemaProps): JSX.Element {
  let host!: HTMLDivElement;
  const rest = omit(props, "class");

  drawLoaded({
    host: () => host,
    load: () => import("@ryangreenup/asciinema"),
    draw: ({ AsciinemaPlayer: Player }) =>
      render(() => <Player {...rest} />, host),
  });

  return (
    <div
      ref={host}
      class={cn("fd-asciinema not-prose my-6 block min-h-24", props.class)}
    />
  );
}

export const asciinemaComponents = { AsciinemaPlayer };
