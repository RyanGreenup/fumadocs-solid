import type { ComponentProps } from "@solidjs/web";

import { omit, Show } from "solid-js";

import { cn } from "@/utils/cn";

import type { TOCItemInfo, TOCTrackLayout } from "./toc";

import { TOCTrack, useTOCItems } from ".";
import { createItem } from "./item";

export { TOCEmpty } from "./default";

export type TOCItemsProps = ComponentProps<"div">;

const layoutBlock: TOCTrackLayout = (block, spy) => {
  const container = block.parentElement!;
  // measured on resize only, so active changes never read layout
  const positions = new Map<string, [top: number, bottom: number]>();
  let height = 0;
  let frame: number | undefined;

  const update = (items: TOCItemInfo[]) => {
    let top = -1;
    let bottom = -1;
    for (const item of items) {
      if (!item.active) continue;
      const pos = positions.get(item.original.url);
      if (!pos) continue;
      if (top === -1) top = pos[0];
      bottom = pos[1];
    }

    if (top === -1) {
      block.style.clipPath = "";
      return;
    }
    block.style.clipPath = `inset(${top}px 0 ${height - bottom}px round 8px)`;
    // place the block instantly at first, only animate the changes after
    if (frame === undefined)
      frame = requestAnimationFrame(() => block.setAttribute("data-ready", ""));
  };

  const observer = new ResizeObserver(() => {
    positions.clear();
    for (const anchor of container.getElementsByTagName("a")) {
      const href = anchor.getAttribute("href");
      if (href)
        positions.set(href, [
          anchor.offsetTop,
          anchor.offsetTop + anchor.offsetHeight,
        ]);
    }
    height = container.clientHeight;
    update(spy.infos());
  });

  observer.observe(container);
  const unsubscribe = spy.subscribe(() => update(spy.infos()));
  return () => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    observer.disconnect();
    unsubscribe();
  };
};

export function TOCItems(props: TOCItemsProps) {
  return (
    <div
      {...omit(props, "children")}
      class={cn("relative flex flex-col", props.class)}
    >
      <Show when={useTOCItems()} keyed>
        {(_items) => (
          <TOCTrack
            layout={layoutBlock}
            class="absolute inset-0 bg-linear-to-r from-fd-primary/10 [clip-path:inset(0_0_100%)] data-ready:transition-[clip-path] duration-300 ease-out"
          />
        )}
      </Show>
      {props.children}
    </div>
  );
}

export const TOCItem = createItem("block");
