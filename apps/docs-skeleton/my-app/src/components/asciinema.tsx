import type { AsciinemaPlayerProps } from "@ryangreenup/asciinema";
import type { JSX } from "@solidjs/web";

import { render } from "@solidjs/web";
import { omit, onSettled } from "solid-js";

import { cn } from "../lib/cn";

type DocsAsciinemaProps = Omit<AsciinemaPlayerProps, "class"> & {
  class?: string;
};

// The player draws in the browser only, so the server renders an empty box
// and the player is loaded and created into it after hydration.
function AsciinemaPlayer(props: DocsAsciinemaProps): JSX.Element {
  let host!: HTMLDivElement;
  const rest = omit(props, "class");

  onSettled(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    void import("@ryangreenup/asciinema").then(
      ({ AsciinemaPlayer: Player }) => {
        if (cancelled || !host.isConnected) return;
        dispose = render(() => <Player {...rest} />, host);
      },
    );
    return () => {
      cancelled = true;
      dispose?.();
    };
  });

  return (
    <div
      ref={host}
      class={cn("fd-asciinema not-prose my-6 block min-h-24", props.class)}
    />
  );
}

export const asciinemaComponents = { AsciinemaPlayer };
