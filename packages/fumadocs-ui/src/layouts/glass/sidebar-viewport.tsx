import type { JSX } from "@solidjs/web";

import {
  ScrollArea,
  ScrollAreaViewport,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
} from "@ui-sdk/solid/scroll-area";

import { SidebarItems } from "./sidebar-items";

/** The scrolling links and page tree. */
function SidebarViewport(): JSX.Element {
  return (
    <ScrollArea type="hover" class="min-h-0 flex-1">
      <ScrollAreaViewport class="size-full rounded-[inherit] p-2 [mask-image:linear-gradient(to_bottom,transparent,white_16px,white_calc(100%-16px),transparent)]">
        <ScrollAreaContent class="flex flex-col">
          <SidebarItems />
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar
        orientation="vertical"
        class="flex h-full w-1.5 select-none transition-opacity opacity-0 data-visible:opacity-100"
      >
        <ScrollAreaThumb class="relative flex-1 rounded-full bg-fd-border" />
      </ScrollAreaScrollbar>
    </ScrollArea>
  );
}

export { SidebarViewport };
