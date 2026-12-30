import type { ComponentProps, JSX } from "@solidjs/web";
import type { TOCItemType } from "fumadocs-core/toc";

import { createMemo, omit, Show } from "solid-js";

import { cn } from "@/utils/cn";

import type { TOCTrackLayout } from "./toc";
import type { ItemBox } from "./track";

import { useTOCItems } from ".";
import { createItem } from "./item";
import {
  clipTrack,
  drawTrack,
  followTrack,
  LineTrack,
  measureItems,
  trackElements,
} from "./track";

type TOCItemsProps = ComponentProps<"div">;

/** A list beside an angled line, highlighted at the active items. */
function TOCItems(props: TOCItemsProps): JSX.Element {
  const rest = omit(props, "children");
  return (
    <div {...rest} class={cn("relative flex flex-col", props.class)}>
      <Show when={useTOCItems()} keyed>
        {(items) => (
          <Show when={items.length > 0}>
            <ThumbTrack items={items} />
          </Show>
        )}
      </Show>
      {props.children}
    </div>
  );
}

function createLayout(items: TOCItemType[]): TOCTrackLayout {
  return (track, spy) => {
    const { container, svg } = trackElements(track);
    let boxes = new Map<string, ItemBox>();

    return followTrack(container, spy, {
      measure: () => {
        boxes = measureItems(container, items, "clerk");
        const points = [...boxes.values()].map(
          ({ x, top, bottom }) => `${x} ${top} L${x} ${bottom}`,
        );
        const line = points.length > 0 ? `M${points.join(" L ")}` : "";
        drawTrack({ track, items, boxes, line });
      },
      update: () => {
        const active = spy.infos().flatMap((info) => {
          const box = boxes.get(info.original.url);
          return info.active && box ? [box] : [];
        });
        clipTrack(svg, active.at(0), active.at(-1));
      },
    });
  };
}

function ThumbTrack(props: { items: TOCItemType[] }): JSX.Element {
  const layout = createMemo(() => createLayout(props.items));

  return <LineTrack layout={layout()} items={props.items} />;
}

const TOCItem = createItem("clerk");

export type { TOCItemsProps };
export { TOCItems, TOCItem };
export { TOCEmpty } from "./default";
