import type { JSX } from "@solidjs/web";

import {
  ScrollArea,
  ScrollAreaViewport,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
} from "@ui-sdk/solid/scroll-area";
import { createMemo, onSettled, For } from "solid-js";

import { cn } from "@/utils/cn";

import { useSpaciousLayout } from "./context";
import { follow } from "./follow";
import { SidebarLinkItem, SidebarPageTree } from "./sidebar-items";

/** The scrolling links and page tree. */
function SidebarViewport(): JSX.Element {
  const layout = useSpaciousLayout();
  const links = createMemo(() =>
    layout.menuItems.filter((item) => item.type !== "icon"),
  );
  let area!: HTMLDivElement;
  let block!: HTMLDivElement;
  onSettled(() => follow(area, block));
  return (
    <ScrollArea class="min-h-0 flex-1 mt-2">
      <ScrollAreaViewport class="size-full overscroll-contain px-3 pt-4 pb-8 mask-t-from-[calc(100%-16px)] mask-b-from-[calc(100%-32px)]">
        <ScrollAreaContent
          ref={(el) => {
            area = el;
          }}
          class="relative flex flex-col"
        >
          {/* inset to keep apart from the background of active item */}
          <div
            ref={(el) => {
              block = el;
            }}
            aria-hidden="true"
            class="absolute top-0 left-0 py-0.5 rounded-lg bg-fd-accent/60 bg-clip-content opacity-0 pointer-events-none transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:transition-[translate,width,height,opacity]"
          />
          <For each={links()}>
            {(item, i) => (
              <SidebarLinkItem
                item={item}
                class={cn(i() === links().length - 1 && "mb-6")}
              />
            )}
          </For>
          <div class="flex flex-col">
            <SidebarPageTree />
          </div>
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar
        class={(s) =>
          cn(
            "flex w-1.5 py-2 select-none transition-opacity",
            !s.hovering && "opacity-0",
          )
        }
      >
        <ScrollAreaThumb class="flex-1 rounded-full bg-fd-border" />
      </ScrollAreaScrollbar>
    </ScrollArea>
  );
}

export { SidebarViewport };
