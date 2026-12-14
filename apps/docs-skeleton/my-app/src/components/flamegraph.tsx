import type {
  FlameFrame,
  FlameUnit,
  FlamegraphProps,
} from "@ryangreenup/flamechart";
import type { JSX } from "@solidjs/web";

import { render } from "@solidjs/web";
import { createSignal, omit, onSettled, Show } from "solid-js";

import { cn } from "../lib/cn";

export type FlamegraphMdxProps = Omit<FlamegraphProps, "class" | "data"> & {
  class?: string;
  /**
   * The profile as folded stacks: one stack per line, frames joined by `;`,
   * a space, then the value. Import a `.folded` file with `?raw` to use one.
   */
  folded?: string;
  /** Folded stacks of a later profile. Giving them makes the graph a diff. */
  comparison?: string;
  /** The unit of the folded values. Defaults to a plain count. */
  unit?: FlameUnit;
  /** A profile already turned into a frame. Wins over `folded`. */
  data?: FlameFrame;
  /** The minimum height of the graph, in pixels or as a CSS length. Defaults to 24rem. */
  height?: number | string;
};

/**
 * A flame graph of a profile, with a table of its symbols, search, a sandwich
 * view and a menu on each bar, for MDX.
 *
 * The graph draws on a canvas and measures the page, so the server renders a
 * box and the graph is loaded and drawn into it after hydration.
 */
export function Flamegraph(props: FlamegraphMdxProps): JSX.Element {
  let host!: HTMLDivElement;
  const [ready, setReady] = createSignal(false);
  const rest = omit(
    props,
    "class",
    "comparison",
    "data",
    "folded",
    "height",
    "unit",
  );

  onSettled(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    void import("@ryangreenup/flamechart").then((flamechart) => {
      if (cancelled || !host.isConnected) return;
      const frame = (): FlameFrame =>
        props.data ??
        flamechart.foldedToFrame({
          baseline: props.folded ?? "",
          comparison: props.comparison,
          unit: props.unit,
        });
      setReady(true);
      dispose = render(
        () => <flamechart.Flamegraph {...rest} data={frame()} />,
        host,
      );
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  });

  return (
    <div
      class={cn("fd-flamegraph not-prose relative my-6", props.class)}
      style={{
        "min-height":
          typeof props.height === "number"
            ? `${props.height}px`
            : (props.height ?? "24rem"),
      }}
    >
      <Show when={!ready()}>
        <div
          class="absolute inset-0 animate-pulse rounded-xl border bg-fd-card"
          aria-hidden="true"
        />
      </Show>
      <div ref={host} />
    </div>
  );
}

export const flamegraphComponents = { Flamegraph };
