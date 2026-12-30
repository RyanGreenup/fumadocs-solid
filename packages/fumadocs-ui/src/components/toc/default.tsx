import type { ComponentProps, JSX } from "@solidjs/web";
import type { TOCItemType } from "fumadocs-core/toc";

import { createMemo, omit, Show } from "solid-js";

import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import type { TOCTrackLayout } from "./toc";
import type { ItemBox } from "./track";

import { useTOCItems } from ".";
import { createItem } from "./item";
import { stepOf } from "./toc";
import {
  clipTrack,
  drawTrack,
  followTrack,
  LineTrack,
  measureItems,
  trackElements,
} from "./track";

interface TOCItemsProps extends ComponentProps<"div"> {
  thumbBox?: boolean;
}

/** A list beside a curved line, highlighted at the active items. */
function TOCItems(props: TOCItemsProps): JSX.Element {
  const track = createMemo(() => {
    const items = useTOCItems();
    return items.length > 0 && { items, thumbBox: props.thumbBox !== false };
  });

  const rest = omit(props, "thumbBox", "children");
  return (
    <div {...rest} class={cn("relative flex flex-col", props.class)}>
      <Show when={track()} keyed>
        {(options) => <ThumbTrack {...options} />}
      </Show>
      {props.children}
    </div>
  );
}

/** Stands in for the list when the page has no headings. */
function TOCEmpty(): JSX.Element {
  return (
    <div class="rounded-lg border bg-fd-card p-3 text-xs text-fd-muted-foreground">
      {t("No Headings")}
    </div>
  );
}

interface TrackBox extends ItemBox {
  /** length of the track until `top` */
  offset: number;
}

interface ActiveBox extends TrackBox {
  index: number;
  step: number | undefined;
}

/** Joins the items with curves, and measures how far along the line each one is. */
function joinBoxes(
  boxes: Map<string, ItemBox>,
  lengthOf: (path: string) => number,
): { line: string; placed: Map<string, TrackBox> } {
  const placed = new Map<string, TrackBox>();
  const line: string[] = [];
  let length = 0;
  let last!: ItemBox | undefined;
  for (const [url, box] of boxes) {
    const { x, top, bottom } = box;
    if (last) {
      const curve = `C ${last.x} ${top - 4} ${x} ${last.bottom + 4} ${x} ${top}`;
      line.push(`${curve} L${x} ${bottom}`);
      length += lengthOf(`M${last.x} ${last.bottom} ${curve}`);
    } else {
      line.push(`M${x} ${top} L${x} ${bottom}`);
    }
    placed.set(url, { ...box, offset: length });
    length += bottom - top;
    last = box;
  }
  return { line: line.join(" "), placed };
}

interface ThumbRange {
  start: number;
  end: number;
  isUp: boolean;
}

function movesUp(
  previous: ThumbRange | undefined,
  start: number,
  end: number,
): boolean {
  if (!previous) {
    return false;
  }
  const isSame = previous.start === start && previous.end === end;
  return isSame ? previous.isUp : previous.start > start || previous.end > end;
}

/** Moves the thumb to the end of the active range that it travels towards. */
function moveThumb(
  thumb: HTMLElement,
  [first, last]: [ActiveBox, ActiveBox],
  isUp: boolean,
): void {
  const { step } = isUp ? first : last;
  const distance = isUp ? first.offset : last.offset + last.bottom - last.top;
  thumb.style.offsetDistance = `${distance}px`;
  thumb.style.opacity = step === undefined ? "1" : "0";
}

function createLayout(items: TOCItemType[], thumbBox: boolean): TOCTrackLayout {
  return (track, spy) => {
    const { container, svg } = trackElements(track);
    const thumb = thumbBox
      ? (track.querySelector("div") ?? undefined)
      : undefined;
    const segment = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "path",
    );
    const lengthOf = (path: string): number => {
      segment.setAttribute("d", path);
      return segment.getTotalLength();
    };
    let placed = new Map<string, TrackBox>();
    let previous!: ThumbRange | undefined;

    return followTrack(container, spy, {
      measure: () => {
        const boxes = measureItems(container, items, "default");
        const joined = joinBoxes(boxes, thumb ? lengthOf : () => 0);
        ({ placed } = joined);
        drawTrack({ track, items, boxes, line: joined.line });
        if (thumb) {
          thumb.style.offsetPath = `path("${joined.line}")`;
        }
      },
      update: () => {
        const active = spy.infos().flatMap((info, index): ActiveBox[] => {
          const box = placed.get(info.original.url);
          return info.active && box
            ? [{ ...box, index, step: stepOf(info.original) }]
            : [];
        });
        const first = active.at(0);
        const last = active.at(-1);
        clipTrack(svg, first, last);
        if (!thumb) {
          return;
        }
        if (!first || !last) {
          thumb.style.opacity = "0";
          return;
        }
        const isUp = movesUp(previous, first.index, last.index);
        previous = { start: first.index, end: last.index, isUp };
        moveThumb(thumb, [first, last], isUp);
      },
    });
  };
}

function ThumbTrack(props: {
  items: TOCItemType[];
  thumbBox: boolean;
}): JSX.Element {
  const layout = createMemo(() => createLayout(props.items, props.thumbBox));

  return (
    <LineTrack layout={layout()} items={props.items}>
      <Show when={props.thumbBox}>
        <div class="absolute left-0 size-1 bg-fd-primary rounded-full opacity-0 transition-[opacity,offset-distance]" />
      </Show>
    </LineTrack>
  );
}

const TOCItem = createItem("default");

export type { TOCItemsProps };
export { TOCItems, TOCEmpty, TOCItem };
