import type { ComponentProps, JSX } from "@solidjs/web";

import { omit, Show } from "solid-js";

import { cn } from "@/utils/cn";
import { present } from "@/utils/present";

import type { TOCTrackLayout } from "./toc";

import { TOCTrack, useTOCItems } from ".";
import { createItem } from "./item";

type TOCItemsProps = ComponentProps<"div">;

const layoutBlock: TOCTrackLayout = (block, spy) => {
  const container = present(block.parentElement, "track container");
  // measured on resize only, so active changes never read layout
  const positions = new Map<string, { top: number; bottom: number }>();
  let height = 0;
  let frame = 0;

  const update = (): void => {
    const active = spy.infos().flatMap((item) => {
      const position = positions.get(item.original.url);
      return item.active && position ? [position] : [];
    });
    const first = active.at(0);
    const last = active.at(-1);
    if (!first || !last) {
      block.style.clipPath = "";
      return;
    }
    block.style.clipPath = `inset(${first.top}px 0 ${height - last.bottom}px round 8px)`;
    // place the block instantly at first, only animate the changes after
    if (frame === 0) {
      frame = requestAnimationFrame(() => {
        block.dataset.ready = "";
      });
    }
  };

  const observer = new ResizeObserver(() => {
    positions.clear();
    for (const anchor of container.querySelectorAll("a")) {
      const top = anchor.offsetTop;
      positions.set(anchor.getAttribute("href") ?? "", {
        top,
        bottom: top + anchor.offsetHeight,
      });
    }
    height = container.clientHeight;
    update();
  });

  observer.observe(container);
  const unsubscribe = spy.subscribe(update);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    unsubscribe();
  };
};

/** A list whose active items share one highlighted block. */
function TOCItems(props: TOCItemsProps): JSX.Element {
  const rest = omit(props, "children");
  return (
    <div {...rest} class={cn("relative flex flex-col", props.class)}>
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

const TOCItem = createItem("block");

export type { TOCItemsProps };
export { TOCItems, TOCItem };
export { TOCEmpty } from "./default";
