import type { JSX } from "@solidjs/web";
import type { TOCItemType } from "fumadocs-core/toc";

import { For, Show } from "solid-js";

import { present } from "@/utils/present";

import type { Variant } from "./item";
import type { TOCSpy, TOCTrackLayout } from "./toc";

import { TOCTrack } from ".";
import { lineOffset } from "./item";
import { stepOf } from "./toc";

/** Where the line passes an item, relative to the list. */
interface ItemBox {
  x: number;
  top: number;
  bottom: number;
}

interface TrackElements {
  container: HTMLElement;
  svg: SVGSVGElement;
  path: SVGPathElement;
}

/** The elements that `<LineTrack />` renders, and the list around them. */
function trackElements(track: HTMLElement): TrackElements {
  const svg = present(track.querySelector("svg"), "track svg");
  return {
    container: present(track.parentElement, "track container"),
    svg,
    path: present(svg.querySelector("path"), "track path"),
  };
}

const pixels = (length: string): number => Number(length.replace("px", ""));

/** Measures the items by URL. Items without a link in the list are left out. */
function measureItems(
  container: HTMLElement,
  items: TOCItemType[],
  variant: Variant,
): Map<string, ItemBox> {
  const anchors = new Map(
    Array.from(container.querySelectorAll("a"), (anchor) => [
      anchor.getAttribute("href"),
      anchor,
    ]),
  );
  return new Map(
    items.flatMap((item): [string, ItemBox][] => {
      const anchor = anchors.get(item.url);
      if (!anchor) {
        return [];
      }
      const styles = getComputedStyle(anchor);
      const box = {
        x: lineOffset(item.depth, variant) + 0.5,
        top: anchor.offsetTop + pixels(styles.paddingTop),
        bottom:
          anchor.offsetTop + anchor.clientHeight - pixels(styles.paddingBottom),
      };
      return [[item.url, box]];
    }),
  );
}

interface Drawing {
  track: HTMLElement;
  items: TOCItemType[];
  boxes: Map<string, ItemBox>;
  line: string;
}

/** Writes the measured line. Call it after all reads, or it forces another layout. */
function drawTrack({ track, items, boxes, line }: Drawing): void {
  const { svg, path } = trackElements(track);
  const steps = items.filter((item) => stepOf(item) !== undefined);
  for (const [index, badge] of svg.querySelectorAll("g").entries()) {
    const box = boxes.get(steps[index]?.url ?? "");
    if (box) {
      badge.setAttribute(
        "transform",
        `translate(${box.x}, ${(box.top + box.bottom) / 2})`,
      );
    }
  }
  const all = [...boxes.values()];
  path.setAttribute("d", line);
  track.style.width = `${Math.max(0, ...all.map(({ x }) => x + 8))}px`;
  track.style.height = `${Math.max(0, ...all.map(({ bottom }) => bottom))}px`;
}

/** Shows the part of the line between two items, or all of it as inactive. */
function clipTrack(
  svg: SVGSVGElement,
  first: ItemBox | undefined,
  last: ItemBox | undefined,
): void {
  svg.style.clipPath =
    first && last
      ? `polygon(0 ${first.top}px, 100% ${first.top}px, 100% ${last.bottom}px, 0 ${last.bottom}px)`
      : "";
}

/** Measures again when the list resizes, and updates when the active items change. */
function followTrack(
  container: HTMLElement,
  spy: TOCSpy,
  { measure, update }: { measure: () => void; update: () => void },
): () => void {
  // called after layout and before paint, so the track never lags behind the items
  const observer = new ResizeObserver(() => {
    if (container.clientHeight !== 0) {
      measure();
      update();
    }
  });
  observer.observe(container);
  const unsubscribe = spy.subscribe(update);
  return () => {
    observer.disconnect();
    unsubscribe();
  };
}

/** The highlighted line, with a badge on each step. */
function LineTrack(props: {
  items: TOCItemType[];
  layout: TOCTrackLayout;
  children?: JSX.Element;
}): JSX.Element {
  return (
    <TOCTrack
      layout={props.layout}
      class="absolute top-0 inset-s-0 origin-center rtl:-scale-x-100"
    >
      <svg
        aria-hidden="true"
        class="absolute size-full [clip-path:polygon(0_0,100%_0,100%_0,0_0)] transition-[clip-path]"
      >
        <path class="stroke-fd-primary" stroke-width="1" fill="none" />
        <For each={props.items}>
          {(item) => (
            <Show when={stepOf(item) !== undefined}>
              <g>
                <circle r="8" class="fill-fd-primary" />
                <text
                  text-anchor="middle"
                  alignment-baseline="central"
                  dominant-baseline="middle"
                  class="fill-fd-primary-foreground font-medium text-xs leading-none font-mono rtl:-scale-x-100"
                >
                  {stepOf(item)}
                </text>
              </g>
            </Show>
          )}
        </For>
      </svg>
      {props.children}
    </TOCTrack>
  );
}

export type { ItemBox };
export {
  clipTrack,
  drawTrack,
  followTrack,
  LineTrack,
  measureItems,
  trackElements,
};
