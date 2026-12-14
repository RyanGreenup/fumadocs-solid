import type { JSX } from "@solidjs/web";
import type { Options, Player, Source } from "asciinema-player";

import { create } from "asciinema-player";
import { createEffect, createSignal, onSettled } from "solid-js";

/** The theme the player uses when `theme` is left out. */
const DEFAULT_THEME = "fumadocs";

// Every option the player takes, read one by one so each is tracked
const OPTION_KEYS = [
  "adaptivePalette",
  "audioUrl",
  "autoPlay",
  "autoplay",
  "boldIsBright",
  "cols",
  "controls",
  "cursorMode",
  "fit",
  "idleTimeLimit",
  "keystrokeOverlay",
  "logger",
  "loop",
  "markers",
  "pauseOnMarkers",
  "poster",
  "preload",
  "rows",
  "speed",
  "startAt",
  "terminalFontFamily",
  "terminalFontSize",
  "terminalLineHeight",
  "theme",
] as const satisfies readonly (keyof Options)[];

type AsciinemaPlayerProps = Options & {
  class?: string;
  /**
   * Called with the player each time one is created, to play, pause, seek or
   * listen for events from the page.
   */
  onReady?: (player: Player) => void;
  /**
   * The recording: the URL of an asciicast file, `{ url }`, or `{ data }`
   * holding the recording itself.
   */
  src: Source;
};

/**
 * Plays an asciinema terminal recording. The player is created in the
 * browser once the element is in the document, created again when `src`, an
 * option or the colour scheme changes, and disposed when the component
 * unmounts.
 */
function AsciinemaPlayer(props: AsciinemaPlayerProps): JSX.Element {
  const [host, setHost] = createSignal<HTMLDivElement>();
  const [connected, setConnected] = createSignal(false);
  // Changes whenever anything that can pick the light or dark palette does
  const [scheme, setScheme] = createSignal("");

  // The player measures its text when it is created, which needs the element
  // in the document. Refs are set before insertion, so wait a frame.
  onSettled(() => {
    const frame = requestAnimationFrame(() => {
      setConnected(true);
    });
    // The player reads its colours once, so follow the colour scheme: the
    // root `data-color-scheme` attribute, a root `dark` class, and the
    // device preference that `data-color-scheme="system"` defers to
    const root = document.documentElement;
    const media = matchMedia("(prefers-color-scheme: dark)");
    const readScheme = (): void => {
      setScheme(
        [
          root.dataset["colorScheme"] ?? "",
          root.classList.contains("dark") ? "dark" : "",
          media.matches ? "prefers-dark" : "",
        ].join(" "),
      );
    };
    readScheme();
    const observer = new MutationObserver(readScheme);
    observer.observe(root, {
      attributeFilter: ["class", "data-color-scheme"],
      attributes: true,
    });
    media.addEventListener("change", readScheme);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      media.removeEventListener("change", readScheme);
    };
  });

  createEffect(
    () => {
      const options: Record<string, unknown> = { theme: DEFAULT_THEME };
      for (const key of OPTION_KEYS) {
        const value = props[key];
        if (value !== undefined) {
          options[key] = value;
        }
      }
      const element = host();
      return connected() && element !== undefined
        ? { element, scheme: scheme(), options, src: props.src }
        : undefined;
    },
    (next) => {
      const player =
        next === undefined
          ? undefined
          : create(next.src, next.element, next.options);
      if (player !== undefined) {
        props.onReady?.(player);
      }
      return () => {
        player?.dispose();
      };
    },
  );

  return (
    <div
      ref={(element) => {
        setHost(element);
      }}
      class={props.class === undefined ? "ap-host" : `ap-host ${props.class}`}
    />
  );
}

export type { AsciinemaPlayerProps };
export { AsciinemaPlayer, DEFAULT_THEME };
